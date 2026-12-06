import { Router } from 'express';
import { asyncRoute } from '../middleware/asyncRoute';
import { BadRequest } from '../middleware/errors';
import { bodyRecord } from '../middleware/parse';
import { config } from '../config';
import { db } from '../db/client';
import { getEngineSettings, type EngineSettingsValue } from '../engine/engine';
import { ENGINE_MAGIC, RISK_PCT } from '../engine/engine-rules';
import { STATS_TARGETS } from './watchlist-stats';
import { listEngineEvents, recordEngineEvent, type EngineEventsQuery } from '../engine/engine-events';

// Spec 077: the engine's settings, one row for everyone; read on each signal, so a change applies from the next.

const router = Router();

export function parseEngineSettings(raw: unknown, knownBrokers: string[]): EngineSettingsValue {
  const body = bodyRecord(raw);
  const { on, brokers, fromHour, target, spreadSaving } = body;
  if (typeof on !== 'boolean') throw new BadRequest('on must be a boolean');
  if (typeof spreadSaving !== 'boolean') throw new BadRequest('spreadSaving must be a boolean');
  if (!Array.isArray(brokers) || brokers.some(b => typeof b !== 'string' || !knownBrokers.includes(b))) {
    throw new BadRequest(`brokers must be a list of: ${knownBrokers.join(', ')}`);
  }
  if (typeof fromHour !== 'number' || !Number.isInteger(fromHour) || fromHour < 0 || fromHour > 23) {
    throw new BadRequest('fromHour must be an integer 0–23');
  }
  if (typeof target !== 'number' || !STATS_TARGETS.includes(target)) {
    throw new BadRequest(`target must be one of ${STATS_TARGETS.join(', ')}`);
  }
  return { on, brokers: [...new Set(brokers as string[])], fromHour, target, spreadSaving };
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

export const settingsText = (s: EngineSettingsValue): string =>
  [s.on ? 'On' : 'Off', s.brokers.length > 0 ? s.brokers.map(b => b.toUpperCase()).join('+') : 'no accounts',
    `From ${String(s.fromHour).padStart(2, '0')}:00`, `Target ${s.target > 0 ? `${s.target}R` : 'Off'}`,
    `spread saving ${s.spreadSaving ? 'on' : 'off'}`].join(' · ');

const withConstants = (settings: EngineSettingsValue) => ({ ...settings, magic: ENGINE_MAGIC, riskPct: RISK_PCT });

router.get('/settings', asyncRoute(async (_req, res) => {
  res.json(withConstants(await getEngineSettings()));
}));

router.put('/settings', asyncRoute(async (req, res) => {
  const settings = parseEngineSettings(req.body, config.brokers.map(b => b.name));
  await db.engineSettings.upsert({ where: { id: 1 }, create: { id: 1, ...settings }, update: settings });
  void recordEngineEvent({ action: 'settings', detail: settingsText(settings) });
  res.json(withConstants(settings));
}));

// Spec 079: the engine's actions, newest first; `before` pages back.
router.get('/events', asyncRoute(async (req, res) => {
  res.json(await listEngineEvents(parseEventsQuery(req.query as Record<string, unknown>)));
}));

export default router;
