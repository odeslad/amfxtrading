import { Router } from 'express';
import { asyncRoute } from '../middleware/asyncRoute';
import { getSignalDetail, getWatchlist } from '../watchlist/watchlist';

const router = Router();

// Spec 073: today's watchlist; kept current over WS (`watchlist`).
router.get('/', (_req, res) => {
  res.json({ rows: getWatchlist() });
});

// Spec 074: every signal of one pair on one broker day (YYYY-MM-DD).
router.get('/detail', asyncRoute(async (req, res) => {
  const { broker, symbol, day } = req.query;
  const match = typeof day === 'string' ? /^(d{4})-(d{2})-(d{2})$/.exec(day) : null;
  if (typeof broker !== 'string' || !broker || typeof symbol !== 'string' || !symbol || !match) {
    res.status(400).json({ error: 'broker, symbol and day (YYYY-MM-DD) are required' });
    return;
  }
  res.json(await getSignalDetail(broker, symbol, Date.UTC(+match[1], +match[2] - 1, +match[3])));
}));

export default router;
