import { Router } from 'express';
import type { SwingTrade } from '@prisma/client';
import { db } from '../db/client';
import { asyncRoute } from '../middleware/asyncRoute';
import { BadRequest } from '../middleware/errors';
import { lastBid } from '../swing/swing';

// Spec 099: the swing trades — closed in a range for the Stats, open with their live R.

const DAY_MS = 86_400_000;
const MAX_RANGE_DAYS = 366;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const dayOf = (raw: unknown, key: string): number => {
  const time = typeof raw === 'string' && DAY_PATTERN.test(raw) ? Date.parse(`${raw}T00:00:00Z`) : NaN;
  if (Number.isNaN(time)) throw new BadRequest(`${key} (YYYY-MM-DD) is required`);
  return time;
};

// Closed from the start of `from` up to the end of `to`.
export function parseRange(query: Record<string, unknown>): { gte: Date; lt: Date } {
  const from = dayOf(query.from, 'from');
  const to = dayOf(query.to, 'to');
  if (from > to) throw new BadRequest('from must not be after to');
  if ((to - from) / DAY_MS >= MAX_RANGE_DAYS) throw new BadRequest(`the range must be under ${MAX_RANGE_DAYS} days`);
  return { gte: new Date(from), lt: new Date(to + DAY_MS) };
}

const round2 = (v: number): number => Math.round(v * 100) / 100;

// The open trade at `bid`: its R now and its MFE, never below what it already reached.
export function withLive(trade: SwingTrade, bid: number | null): SwingTrade & { bid: number | null } {
  if (bid === null) return { ...trade, bid };
  const risk = Math.abs(trade.entryPrice - trade.stop);
  const r = round2((trade.direction === 'buy' ? bid - trade.entryPrice : trade.entryPrice - bid) / risk);
  return { ...trade, bid, r, mfeR: Math.max(trade.mfeR, r) };
}

const router = Router();

router.get('/trades', asyncRoute(async (req, res) => {
  const exitAt = parseRange(req.query as Record<string, unknown>);
  res.json(await db.swingTrade.findMany({ where: { exitAt }, orderBy: { exitAt: 'asc' } }));
}));

router.get('/open', asyncRoute(async (_req, res) => {
  const open = await db.swingTrade.findMany({ where: { exitAt: null }, orderBy: { entryAt: 'asc' } });
  res.json(open.map(t => withLive(t, lastBid(t.broker, t.symbol))));
}));

export default router;
