import { Router } from 'express';
import { asyncRoute } from '../middleware/asyncRoute';
import { BadRequest, NotFound } from '../middleware/errors';
import { bodyRecord } from '../middleware/parse';
import { config } from '../config';
import { db } from '../db/client';
import { getMasterOn } from '../engine/engine';
import { getAccountsSettings, saveAccountExecution, variantStrategy } from '../strategies/store';
import { DAY_TRADING } from '../strategies/catalog';
import { CROSSES } from '../strategies/catalog';
import { notifyStrategies } from './strategies';
import {
  ENGINE_MAGIC, RISK_OPTIONS,
} from '../engine/engine-rules';
import { parseStatsQuery } from './watchlist-stats';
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

function oneOf(body: Record<string, unknown>, key: string, options: number[]): number {
  const value = body[key];
  if (typeof value !== 'number' || !options.includes(value)) throw new BadRequest(`${key} must be one of ${options.join(', ')}`);
  return value;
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

const knownBrokers = (): string[] => config.brokers.map(b => b.name).sort((a, b) => a.localeCompare(b));

router.get('/settings', asyncRoute(async (_req, res) => {
  const brokers = knownBrokers();
  const accounts = await getAccountsSettings(brokers);
  res.json({
    on: await getMasterOn(),
    magic: ENGINE_MAGIC,
    accounts: brokers.map(broker => {
      const { pairs, ...account } = accounts.get(broker)!;
      return { broker, ...account, pairsOff: CROSSES.filter(p => !pairs.includes(p)) };
    }),
  });
}));

router.put('/settings', asyncRoute(async (req, res) => {
  const on = parseMasterSwitch(req.body);
  await db.engineSettings.upsert({ where: { id: 1 }, create: { id: 1, on }, update: { on } });
  void recordEngineEvent({ action: 'settings', detail: `Engine ${on ? 'on' : 'off'}` });
  res.json({ on });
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

// Spec 100: the engine trades day trading only, so an account never takes another strategy's variant.
export function checkEngineVariant(variantId: number, strategy: string | null): void {
  if (strategy === null) throw new BadRequest(`unknown variant ${variantId}`);
  if (strategy !== DAY_TRADING) throw new BadRequest(`variant ${variantId} is not a day trading variant: the engine trades day trading only`);
}

router.put('/accounts/:broker', asyncRoute(async (req, res) => {
  const broker = String(req.params.broker);
  if (!knownBrokers().includes(broker)) throw new NotFound(`unknown broker ${broker}`);
  const execution = parseAccountExecution(req.body);
  checkEngineVariant(execution.variantId, await variantStrategy(execution.variantId));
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
