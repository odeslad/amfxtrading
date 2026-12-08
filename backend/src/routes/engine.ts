import { Router } from 'express';
import { asyncRoute } from '../middleware/asyncRoute';
import { BadRequest, NotFound } from '../middleware/errors';
import { bodyRecord } from '../middleware/parse';
import { config } from '../config';
import { db } from '../db/client';
import { getMasterOn } from '../engine/engine';
import type { AccountSettingsValue } from '../strategies/account-settings';
import { getAccountsSettings, saveAccountExecution, saveAccountSettings, variantExists } from '../strategies/store';
import { notifyStrategies } from './strategies';
import {
  ENGINE_MAGIC, PAUSE_FROM_OPTIONS, PAUSE_TO_OPTIONS, RISK_OPTIONS, SPREAD_RATIO_OPTIONS, SPREAD_WINDOW_OPTIONS, clockText,
} from '../engine/engine-rules';
import { parseStatsQuery, STATS_TARGETS } from './watchlist-stats';
import { parseDay } from './watchlist';
import { getEngineStats } from '../engine/engine-stats';
import { listEngineEvents, recordEngineEvent, type EngineEventsQuery } from '../engine/engine-events';

// Spec 077 + 082: the master switch and each account's settings; read on each signal, so a change applies from the next.

const router = Router();

export function parseMasterSwitch(raw: unknown): boolean {
  const { on } = bodyRecord(raw);
  if (typeof on !== 'boolean') throw new BadRequest('on must be a boolean');
  return on;
}

export function parseAccountSettings(raw: unknown): AccountSettingsValue {
  const body = bodyRecord(raw);
  const { on, fromHour, target, spreadSaving } = body;
  if (typeof on !== 'boolean') throw new BadRequest('on must be a boolean');
  if (typeof spreadSaving !== 'boolean') throw new BadRequest('spreadSaving must be a boolean');
  if (typeof fromHour !== 'number' || !Number.isInteger(fromHour) || fromHour < 0 || fromHour > 23) {
    throw new BadRequest('fromHour must be an integer 0–23');
  }
  if (typeof target !== 'number' || !STATS_TARGETS.includes(target)) {
    throw new BadRequest(`target must be one of ${STATS_TARGETS.join(', ')}`);
  }
  return {
    on, fromHour, target, spreadSaving,
    riskPct: oneOf(body, 'riskPct', RISK_OPTIONS),
    pauseFrom: oneOf(body, 'pauseFrom', PAUSE_FROM_OPTIONS),
    pauseTo: oneOf(body, 'pauseTo', PAUSE_TO_OPTIONS),
    spreadRatio: oneOf(body, 'spreadRatio', SPREAD_RATIO_OPTIONS),
    spreadWindow: oneOf(body, 'spreadWindow', SPREAD_WINDOW_OPTIONS),
    pairsOff: parsePairsOff(body.pairsOff),
  };
}

function oneOf(body: Record<string, unknown>, key: string, options: number[]): number {
  const value = body[key];
  if (typeof value !== 'number' || !options.includes(value)) throw new BadRequest(`${key} must be one of ${options.join(', ')}`);
  return value;
}

const MAX_PAIRS = 64;

function parsePairsOff(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > MAX_PAIRS) throw new BadRequest(`pairsOff must be a list of at most ${MAX_PAIRS} pairs`);
  if (value.some(p => typeof p !== 'string' || p === '') || new Set(value).size !== value.length) {
    throw new BadRequest('pairsOff must hold unique pair names');
  }
  return value as string[];
}

const MAX_EVENTS = 200;
const DEFAULT_EVENTS = 50;

export function parseEventsQuery(query: Record<string, unknown>): EngineEventsQuery {
  const { broker, before, limit } = query;
  if (broker !== undefined && (typeof broker !== 'string' || broker === '')) throw new BadRequest('broker must be a broker name');
  const toInt = (value: unknown, key: string): number | undefined => {
    if (value === undefined) return undefined;
    const n = Number(value);
    if (typeof value !== 'string' || !Number.isInteger(n) || n < 1) throw new BadRequest(`${key} must be a positive integer`);
    return n;
  };
  const size = toInt(limit, 'limit') ?? DEFAULT_EVENTS;
  if (size > MAX_EVENTS) throw new BadRequest(`limit must be at most ${MAX_EVENTS}`);
  return { broker: broker as string | undefined, before: toInt(before, 'before'), limit: size };
}

export const settingsText = (s: AccountSettingsValue): string =>
  [s.on ? 'On' : 'Off', `From ${String(s.fromHour).padStart(2, '0')}:00`, `Target ${s.target > 0 ? `${s.target}R` : 'Off'}`,
    `Risk ${s.riskPct}%`, `Pause ${clockText(s.pauseFrom)}–${clockText(s.pauseTo)}`,
    s.spreadRatio > 0 ? `Spread ${s.spreadRatio}×/${s.spreadWindow}m` : 'Spread off',
    `spread saving ${s.spreadSaving ? 'on' : 'off'}`,
    s.pairsOff.length > 0 ? `Pairs off: ${s.pairsOff.join(', ')}` : 'All pairs'].join(' · ');

const knownBrokers = (): string[] => config.brokers.map(b => b.name).sort((a, b) => a.localeCompare(b));

router.get('/settings', asyncRoute(async (_req, res) => {
  const brokers = knownBrokers();
  const accounts = await getAccountsSettings(brokers);
  res.json({ on: await getMasterOn(), magic: ENGINE_MAGIC, accounts: brokers.map(broker => ({ broker, ...accounts.get(broker) })) });
}));

router.put('/settings', asyncRoute(async (req, res) => {
  const on = parseMasterSwitch(req.body);
  await db.engineSettings.upsert({ where: { id: 1 }, create: { id: 1, on }, update: { on } });
  void recordEngineEvent({ action: 'settings', detail: `Engine ${on ? 'on' : 'off'}` });
  res.json({ on });
}));

router.put('/settings/:broker', asyncRoute(async (req, res) => {
  const broker = String(req.params.broker);
  if (!knownBrokers().includes(broker)) throw new NotFound(`unknown broker ${broker}`);
  const settings = parseAccountSettings(req.body);
  await saveAccountSettings(broker, settings);
  notifyStrategies();
  void recordEngineEvent({ broker, action: 'settings', detail: settingsText(settings) });
  res.json({ broker, ...settings });
}));

// Spec 092: an account's execution settings and the variant it trades.
export function parseAccountExecution(raw: unknown): { on: boolean; variantId: number; riskPct: number; spreadSaving: boolean } {
  const body = bodyRecord(raw);
  const { on, variantId, spreadSaving } = body;
  if (typeof on !== 'boolean') throw new BadRequest('on must be a boolean');
  if (typeof spreadSaving !== 'boolean') throw new BadRequest('spreadSaving must be a boolean');
  if (typeof variantId !== 'number' || !Number.isInteger(variantId) || variantId < 1) throw new BadRequest('variantId must be a variant id');
  return { on, variantId, spreadSaving, riskPct: oneOf(body, 'riskPct', RISK_OPTIONS) };
}

router.put('/accounts/:broker', asyncRoute(async (req, res) => {
  const broker = String(req.params.broker);
  if (!knownBrokers().includes(broker)) throw new NotFound(`unknown broker ${broker}`);
  const execution = parseAccountExecution(req.body);
  if (!(await variantExists(execution.variantId))) throw new BadRequest(`unknown variant ${execution.variantId}`);
  await saveAccountExecution(broker, execution);
  void recordEngineEvent({ broker, action: 'settings', detail: `${execution.on ? 'On' : 'Off'} · variant ${execution.variantId} · Risk ${execution.riskPct}% · spread saving ${execution.spreadSaving ? 'on' : 'off'}` });
  notifyStrategies();
  res.json({ broker, ...execution });
}));

// Spec 083: the engine's closed trades of a range of signal days, next to the list's result.
router.get('/stats', asyncRoute(async (req, res) => {
  res.json(await getEngineStats(parseStatsQuery(req.query, parseDay)));
}));

// Spec 079: the engine's actions, newest first; `before` pages back.
router.get('/events', asyncRoute(async (req, res) => {
  res.json(await listEngineEvents(parseEventsQuery(req.query as Record<string, unknown>)));
}));

export default router;
