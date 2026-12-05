import { Router } from 'express';
import { asyncRoute } from '../middleware/asyncRoute';
import { BadRequest } from '../middleware/errors';
import { bodyRecord } from '../middleware/parse';
import type { AuthRequest } from '../middleware/requireAuth';
import { config } from '../config';
import { getStats, listConfigs, parseConfigs, parseStatsQuery, replaceConfigs } from './watchlist-stats';
import { getSignalDetail, getWatchlist, getWatchlistOfDay, liveDay } from '../watchlist/watchlist';

const router = Router();

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

// A YYYY-MM-DD broker day as its midnight on the candles' clock; null when not given.
export function parseDay(day: unknown): number | null {
  if (day === undefined) return null;
  const match = typeof day === 'string' ? DAY.exec(day) : null;
  if (!match) throw new BadRequest('day must be YYYY-MM-DD');
  return Date.UTC(+match[1], +match[2] - 1, +match[3]);
}

export function parseDetailQuery(query: Record<string, unknown>): { broker: string; symbol: string; day: number } {
  const { broker, symbol, day } = query;
  if (typeof broker !== 'string' || !broker || typeof symbol !== 'string' || !symbol || day === undefined) {
    throw new BadRequest('broker, symbol and day (YYYY-MM-DD) are required');
  }
  return { broker, symbol, day: parseDay(day) as number };
}

// Spec 073: today's watchlist, kept current over WS (`watchlist`); spec 075: a past day's, rebuilt.
router.get('/', asyncRoute(async (req, res) => {
  const day = parseDay(req.query.day);
  const live = day === null || day === liveDay();
  res.json({ rows: live ? getWatchlist() : await getWatchlistOfDay(day) });
}));

// Spec 074: every signal of one pair on one broker day.
router.get('/detail', asyncRoute(async (req, res) => {
  const { broker, symbol, day } = parseDetailQuery(req.query);
  res.json(await getSignalDetail(broker, symbol, day));
}));

// Spec 076: the stored signals of the closed days in a range; From and Target apply on screen.
router.get('/stats', asyncRoute(async (req, res) => {
  res.json(await getStats(parseStatsQuery(req.query, parseDay)));
}));

router.get('/stats-configs', asyncRoute<AuthRequest>(async (req, res) => {
  res.json(await listConfigs(req.userId!));
}));

router.put('/stats-configs', asyncRoute<AuthRequest>(async (req, res) => {
  const configs = parseConfigs(bodyRecord(req.body)['configs'], config.brokers.map(b => b.name));
  await replaceConfigs(req.userId!, configs);
  res.json(await listConfigs(req.userId!));
}));

export default router;
