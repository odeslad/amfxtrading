import { Router } from 'express';
import { db } from '../db/client';
import { asyncRoute } from '../middleware/asyncRoute';
import { singleQuery } from '../middleware/parse';
import { config } from '../config';
import { isDataProvider } from '../services/data-providers';
import { averageSpread, firstSpread } from '../store/spreads';

const router = Router();

router.get('/', asyncRoute(async (req, res) => {
  const broker = singleQuery(req.query, 'broker');

  // groupBy runs DISTINCT in SQL; findMany+distinct would load every candle row into memory.
  const rows = await db.candle.groupBy({ by: ['symbol'], where: broker ? { broker } : {} });
  res.json(rows.map((r) => r.symbol).sort());
}));

// Spec 109: the average spread of the last 10 minutes, in price units; null without recent ticks.
// A data provider (spec 112) answers the one of the first real broker that has it.
router.get('/spread', (req, res) => {
  const broker = singleQuery(req.query, 'broker');
  const symbol = singleQuery(req.query, 'symbol');
  if (!broker || !symbol) {
    res.status(400).json({ error: 'broker and symbol are required' });
    return;
  }
  const spread = isDataProvider(broker)
    ? firstSpread(config.brokers.map(b => b.name), symbol)
    : averageSpread(broker, symbol);
  res.json({ spread });
});

export default router;
