import { db } from '../db/client';
import { BadRequest } from '../middleware/errors';

// Spec 076: the stored signals of a range of closed days.

const DAY_MS = 86_400_000;
const MAX_RANGE_DAYS = 366;
export const STATS_TARGETS = [0, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export interface StatsQuery {
  from: number;
  to: number;
  broker: string | null;
}

export function parseStatsQuery(query: Record<string, unknown>, parseDay: (day: unknown) => number | null): StatsQuery {
  const from = parseDay(query.from);
  const to = parseDay(query.to);
  if (from === null || to === null) throw new BadRequest('from and to (YYYY-MM-DD) are required');
  if (from > to) throw new BadRequest('from must not be after to');
  if ((to - from) / DAY_MS >= MAX_RANGE_DAYS) throw new BadRequest(`the range must be under ${MAX_RANGE_DAYS} days`);
  const { broker } = query;
  if (broker !== undefined && (typeof broker !== 'string' || !broker)) throw new BadRequest('broker must be a single value');
  return { from, to, broker: broker ?? null };
}

const isoDay = (date: Date): string => date.toISOString().slice(0, 10);

export async function getStats({ from, to, broker }: StatsQuery) {
  const range = { gte: new Date(from), lte: new Date(to) };
  const [days, signals] = await Promise.all([
    db.watchlistDay.findMany({ where: { day: range }, select: { day: true }, orderBy: { day: 'asc' } }),
    db.watchlistDaySignal.findMany({
      where: { day: range, ...(broker ? { broker } : {}) },
      select: { day: true, broker: true, symbol: true, crossAt: true, r: true, mfeR: true, riskPips: true, direction: true, d1State: true },
      orderBy: [{ day: 'asc' }, { crossAt: 'asc' }],
    }),
  ]);
  return {
    days: days.map(d => isoDay(d.day)),
    signals: signals.map(s => ({ ...s, day: isoDay(s.day), crossAt: s.crossAt.toISOString() })),
  };
}
