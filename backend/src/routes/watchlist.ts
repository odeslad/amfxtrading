import { Router } from 'express';
import { asyncRoute } from '../middleware/asyncRoute';
import { BadRequest } from '../middleware/errors';
import { getSignalDetail, getWatchlist } from '../watchlist/watchlist';

const router = Router();

// Spec 073: today's watchlist; kept current over WS (`watchlist`).
router.get('/', (_req, res) => {
  res.json({ rows: getWatchlist() });
});

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseDetailQuery(query: Record<string, unknown>): { broker: string; symbol: string; day: number } {
  const { broker, symbol, day } = query;
  const match = typeof day === 'string' ? DAY.exec(day) : null;
  if (typeof broker !== 'string' || !broker || typeof symbol !== 'string' || !symbol || !match) {
    throw new BadRequest('broker, symbol and day (YYYY-MM-DD) are required');
  }
  return { broker, symbol, day: Date.UTC(+match[1], +match[2] - 1, +match[3]) };
}

// Spec 074: every signal of one pair on one broker day.
router.get('/detail', asyncRoute(async (req, res) => {
  const { broker, symbol, day } = parseDetailQuery(req.query);
  res.json(await getSignalDetail(broker, symbol, day));
}));

export default router;
