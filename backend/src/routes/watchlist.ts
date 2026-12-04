import { Router } from 'express';
import { getWatchlist } from '../watchlist/watchlist';

const router = Router();

// Spec 073: today's watchlist; kept current over WS (`watchlist`).
router.get('/', (_req, res) => {
  res.json({ rows: getWatchlist() });
});

export default router;
