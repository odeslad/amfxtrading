import { Router } from 'express';
import { asyncRoute } from '../middleware/asyncRoute';
import { BadRequest, Conflict, NotFound } from '../middleware/errors';
import { bodyRecord, nonEmptyString } from '../middleware/parse';
import { config } from '../config';
import {
  PAUSE_FROM_OPTIONS, PAUSE_TO_OPTIONS, SPREAD_RATIO_OPTIONS, SPREAD_WINDOW_OPTIONS,
} from '../engine/engine-rules';
import { recordEngineEvent } from '../engine/engine-events';
import { STATS_TARGETS } from './watchlist-stats';
import { STRATEGIES, strategyOf } from '../strategies/catalog';
import type { StrategySettingsValue } from '../strategies/account-settings';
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
const MAX_PAIRS = 64;

const optionOf = (body: Record<string, unknown>, key: string, options: number[]): number => {
  const value = body[key];
  if (typeof value !== 'number' || !options.includes(value)) throw new BadRequest(`${key} must be one of ${options.join(', ')}`);
  return value;
};

export function parseStrategySettings(raw: unknown): StrategySettingsValue {
  const body = bodyRecord(raw);
  return {
    pauseFrom: optionOf(body, 'pauseFrom', PAUSE_FROM_OPTIONS),
    pauseTo: optionOf(body, 'pauseTo', PAUSE_TO_OPTIONS),
    spreadRatio: optionOf(body, 'spreadRatio', SPREAD_RATIO_OPTIONS),
    spreadWindow: optionOf(body, 'spreadWindow', SPREAD_WINDOW_OPTIONS),
  };
}

export function parseVariant(raw: unknown, brokers: string[]): VariantInput {
  const body = bodyRecord(raw);
  const name = nonEmptyString(body.name, 'name').trim();
  if (name === '' || name.length > MAX_NAME) throw new BadRequest(`name must be 1–${MAX_NAME} characters`);
  const { fromHour, target, pairsOff } = body;
  if (typeof fromHour !== 'number' || !Number.isInteger(fromHour) || fromHour < 0 || fromHour > 23) {
    throw new BadRequest('fromHour must be an integer 0–23');
  }
  if (typeof target !== 'number' || !STATS_TARGETS.includes(target)) {
    throw new BadRequest(`target must be one of ${STATS_TARGETS.join(', ')}`);
  }
  if (typeof pairsOff !== 'object' || pairsOff === null || Array.isArray(pairsOff)) throw new BadRequest('pairsOff must map brokers to pairs');
  const parsed: Record<string, string[]> = {};
  for (const [broker, list] of Object.entries(pairsOff as Record<string, unknown>)) {
    if (!brokers.includes(broker)) throw new BadRequest(`unknown broker ${broker}`);
    if (!Array.isArray(list) || list.length > MAX_PAIRS || list.some(p => typeof p !== 'string' || p === '') || new Set(list).size !== list.length) {
      throw new BadRequest(`pairsOff.${broker} must hold at most ${MAX_PAIRS} unique pair names`);
    }
    parsed[broker] = list as string[];
  }
  return { name, fromHour, target, pairsOff: parsed };
}

const knownBrokers = (): string[] => config.brokers.map(b => b.name);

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
  res.json(await Promise.all(STRATEGIES.map(async s => ({
    ...s,
    settings: await getStrategySettings(s.id),
    variants: await listVariants(s.id),
  }))));
}));

router.put('/:id/settings', asyncRoute(async (req, res) => {
  const id = strategyParam(req.params.id);
  const settings = parseStrategySettings(req.body);
  await saveStrategySettings(id, settings);
  void recordEngineEvent({ action: 'settings', detail: `${strategyOf(id)!.name}: pause and spread filter changed` });
  notify();
  res.json(settings);
}));

router.post('/:id/variants', asyncRoute(async (req, res) => {
  const id = strategyParam(req.params.id);
  const input = parseVariant(req.body, knownBrokers());
  const created = await createVariant(id, input);
  if (created === null) throw new Conflict(`a variant named ${input.name} already exists`);
  notify();
  res.status(201).json({ id: created, ...input });
}));

router.put('/:id/variants/:variantId', asyncRoute(async (req, res) => {
  const id = strategyParam(req.params.id);
  const variantId = variantParam(req.params.variantId);
  const input = parseVariant(req.body, knownBrokers());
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
