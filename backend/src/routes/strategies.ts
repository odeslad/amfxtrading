import { Router } from 'express';
import { asyncRoute } from '../middleware/asyncRoute';
import { BadRequest, Conflict, NotFound } from '../middleware/errors';
import { bodyRecord, nonEmptyString } from '../middleware/parse';
import {
  PAUSE_FROM_OPTIONS, PAUSE_TO_OPTIONS, SPREAD_RATIO_OPTIONS, SPREAD_WINDOW_OPTIONS,
} from '../engine/engine-rules';
import { recordEngineEvent } from '../engine/engine-events';
import { STATS_TARGETS } from './watchlist-stats';
import { CROSSES, DAY_TRADING, STRATEGIES, strategyOf, SWING } from '../strategies/catalog';
import { periodsOf, PERIOD_KEYS, samePeriods, type EmaPeriods } from '../watchlist/periods';
import { applyPeriods } from '../watchlist/watchlist';
import { recompute, recomputeStatus } from '../watchlist/watchlist-store';
import { swingRecomputeStatus } from '../swing/swing-store';
import { STOP_PLACEMENTS, type StopPlacement, type StrategySettingsValue } from '../strategies/account-settings';
import type { CaseTps } from '../watchlist/d1-state';
import {
  createVariant, deleteVariant, getStrategySettings, listVariants, saveStrategySettings, updateVariant,
  type VariantInput,
} from '../strategies/store';

// Spec 092: strategies (types in code), their settings and their variants.

const router = Router();

let notify: () => void = () => {};
export const setStrategiesBroadcaster = (fn: () => void): void => { notify = fn; };
export const notifyStrategies = (): void => notify();

const MAX_NAME = 40;

const optionOf = (body: Record<string, unknown>, key: string, options: number[]): number => {
  const value = body[key];
  if (typeof value !== 'number' || !options.includes(value)) throw new BadRequest(`${key} must be one of ${options.join(', ')}`);
  return value;
};

const MIN_PERIOD = 2;
const MAX_PERIOD = 500;

const periodOf = (value: unknown, key: string): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < MIN_PERIOD || value > MAX_PERIOD) {
    throw new BadRequest(`${key} must be an integer ${MIN_PERIOD}–${MAX_PERIOD}`);
  }
  return value;
};

const GAP_KEYS = ['emaGapMin', 'emaGapMax'] as const;
const MAX_GAP = 500;

// Spec 107: a limit in pips, or null for none; never 0.
const gapOf = (value: unknown, key: string): number | null => {
  if (value === null) return null;
  if (typeof value !== 'number' || !(value > 0) || value > MAX_GAP || Math.round(value * 10) / 10 !== value) {
    throw new BadRequest(`${key} must be empty or above 0, up to ${MAX_GAP}, with at most one decimal`);
  }
  return value;
};

type EmaGap = Pick<StrategySettingsValue, typeof GAP_KEYS[number]>;

export function checkEmaGap({ emaGapMin, emaGapMax }: EmaGap): void {
  if (emaGapMin !== null && emaGapMax !== null && emaGapMax < emaGapMin) throw new BadRequest('EMA gap: Max must not be below Min');
}

const TP_KEYS = ['tpWithStrong', 'tpWithNormal', 'tpCounterNormal', 'tpCounterStrong'] as const;

// The TPs (spec 095) are optional: a page from before them keeps saving pause and spread.
export function parseStrategySettings(raw: unknown): Omit<StrategySettingsValue, keyof CaseTps | keyof EmaPeriods | keyof EmaGap | 'stopPlacement'> & Partial<CaseTps> & Partial<EmaPeriods> & Partial<EmaGap> & { stopPlacement?: StopPlacement } {
  const body = bodyRecord(raw);
  const tps: Partial<CaseTps> = {};
  for (const key of TP_KEYS) if (body[key] !== undefined) tps[key] = optionOf(body, key, STATS_TARGETS);
  const periods: Partial<EmaPeriods> = {};
  for (const key of PERIOD_KEYS) if (body[key] !== undefined) periods[key] = periodOf(body[key], key);
  // Spec 106: optional too, so a page from before it keeps the stored placement.
  const { stopPlacement } = body;
  if (stopPlacement !== undefined && !STOP_PLACEMENTS.includes(stopPlacement as StopPlacement)) {
    throw new BadRequest(`stopPlacement must be one of ${STOP_PLACEMENTS.join(', ')}`);
  }
  // Spec 107: optional as well; null removes the limit.
  const gap: Partial<EmaGap> = {};
  for (const key of GAP_KEYS) if (body[key] !== undefined) gap[key] = gapOf(body[key], key);
  return {
    pauseFrom: optionOf(body, 'pauseFrom', PAUSE_FROM_OPTIONS),
    pauseTo: optionOf(body, 'pauseTo', PAUSE_TO_OPTIONS),
    spreadRatio: optionOf(body, 'spreadRatio', SPREAD_RATIO_OPTIONS),
    spreadWindow: optionOf(body, 'spreadWindow', SPREAD_WINDOW_OPTIONS),
    ...tps,
    ...periods,
    ...gap,
    ...(stopPlacement === undefined ? {} : { stopPlacement: stopPlacement as StopPlacement }),
  };
}

// Spec 097: each EMA pair needs its fast period below its slow one.
export function checkPeriods(p: EmaPeriods): void {
  for (const [tf, fast, slow] of [['D1', p.d1Fast, p.d1Slow], ['H1', p.h1Fast, p.h1Slow], ['M5', p.m5Fast, p.m5Slow]] as const) {
    if (fast >= slow) throw new BadRequest(`${tf}: the fast EMA must be below the slow one`);
  }
}

export function parseVariant(raw: unknown): VariantInput {
  const body = bodyRecord(raw);
  const name = nonEmptyString(body.name, 'name').trim();
  if (name === '' || name.length > MAX_NAME) throw new BadRequest(`name must be 1–${MAX_NAME} characters`);
  const { fromHour, pairs } = body;
  if (typeof fromHour !== 'number' || !Number.isInteger(fromHour) || fromHour < 0 || fromHour > 23) {
    throw new BadRequest('fromHour must be an integer 0–23');
  }
  if (!Array.isArray(pairs) || pairs.length === 0 || pairs.some(p => typeof p !== 'string' || !CROSSES.includes(p)) || new Set(pairs).size !== pairs.length) {
    throw new BadRequest('pairs must hold at least one of the crosses, each once');
  }
  return { name, fromHour, pairs: [...pairs as string[]].sort() };
}

const strategyParam = (raw: unknown): string => {
  const id = String(raw);
  if (!strategyOf(id)) throw new NotFound(`unknown strategy ${id}`);
  return id;
};

const variantParam = (raw: unknown): number => {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new BadRequest('variant id must be a positive integer');
  return id;
};

router.get('/', asyncRoute(async (_req, res) => {
  res.json(await Promise.all(STRATEGIES.filter(s => s.listed).map(async s => {
    const settings = await getStrategySettings(s.id);
    return {
      ...s,
      legend: s.legend(settings),
      recompute: s.id === DAY_TRADING ? recomputeStatus() : s.id === SWING ? swingRecomputeStatus() : null,
      settings,
      variants: await listVariants(s.id),
    };
  })));
}));

let onSwingChange: () => void = () => {};
export const setSwingRecompute = (fn: () => void): void => { onSwingChange = fn; };

const SWING_REPLAY_KEYS = ['d1Fast', 'd1Slow', 'h1Fast', 'h1Slow', 'tpWithStrong', 'tpWithNormal', 'stopPlacement', 'emaGapMin', 'emaGapMax'] as const;

// Spec 099: what a settings change sets off, by strategy; a swing change never touches the watchlist.
export function afterSettingsChange(id: string, before: StrategySettingsValue, after: StrategySettingsValue): void {
  if (id === SWING) {
    if (SWING_REPLAY_KEYS.some(key => before[key] !== after[key])) onSwingChange();
    return;
  }
  if (!samePeriods(periodsOf(before), periodsOf(after))) {
    applyPeriods(periodsOf(after));
    void recompute();
  }
}

router.put('/:id/settings', asyncRoute(async (req, res) => {
  const id = strategyParam(req.params.id);
  const before = await getStrategySettings(id);
  const settings = { ...before, ...parseStrategySettings(req.body) };
  checkPeriods(settings);
  checkEmaGap(settings);
  await saveStrategySettings(id, settings);
  afterSettingsChange(id, before, settings);
  void recordEngineEvent({ action: 'settings', detail: `${strategyOf(id)!.name}: settings changed` });
  notify();
  res.json(settings);
}));

router.post('/:id/variants', asyncRoute(async (req, res) => {
  const id = strategyParam(req.params.id);
  const input = parseVariant(req.body);
  const created = await createVariant(id, input);
  if (created === null) throw new Conflict(`a variant named ${input.name} already exists`);
  notify();
  res.status(201).json({ id: created, ...input });
}));

router.put('/:id/variants/:variantId', asyncRoute(async (req, res) => {
  const id = strategyParam(req.params.id);
  const variantId = variantParam(req.params.variantId);
  const input = parseVariant(req.body);
  const result = await updateVariant(id, variantId, input);
  if (result === 'missing') throw new NotFound(`unknown variant ${variantId}`);
  if (result === 'taken') throw new Conflict(`a variant named ${input.name} already exists`);
  void recordEngineEvent({ action: 'settings', detail: `Variant ${input.name} changed` });
  notify();
  res.json({ id: variantId, ...input });
}));

router.delete('/:id/variants/:variantId', asyncRoute(async (req, res) => {
  const id = strategyParam(req.params.id);
  const variantId = variantParam(req.params.variantId);
  const result = await deleteVariant(id, variantId);
  if (result === 'missing') throw new NotFound(`unknown variant ${variantId}`);
  if (result === 'in use') throw new Conflict('the variant is in use by an engine account');
  notify();
  res.status(204).end();
}));

export default router;
