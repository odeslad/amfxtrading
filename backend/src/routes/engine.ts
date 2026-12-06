import { Router } from 'express';
import { asyncRoute } from '../middleware/asyncRoute';
import { BadRequest } from '../middleware/errors';
import { bodyRecord } from '../middleware/parse';
import { config } from '../config';
import { db } from '../db/client';
import { getEngineSettings, type EngineSettingsValue } from '../engine/engine';
import { ENGINE_MAGIC, RISK_PCT } from '../engine/engine-rules';
import { STATS_TARGETS } from './watchlist-stats';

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

const withConstants = (settings: EngineSettingsValue) => ({ ...settings, magic: ENGINE_MAGIC, riskPct: RISK_PCT });

router.get('/settings', asyncRoute(async (_req, res) => {
  res.json(withConstants(await getEngineSettings()));
}));

router.put('/settings', asyncRoute(async (req, res) => {
  const settings = parseEngineSettings(req.body, config.brokers.map(b => b.name));
  await db.engineSettings.upsert({ where: { id: 1 }, create: { id: 1, ...settings }, update: settings });
  console.log(`[ENGINE] settings on=${settings.on} brokers=${settings.brokers.join(',')} from=${settings.fromHour} target=${settings.target} spreadSaving=${settings.spreadSaving}`);
  res.json(withConstants(settings));
}));

export default router;
