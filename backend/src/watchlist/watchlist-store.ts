import { db } from '../db/client';
import { getWatchlistOfDay, type WatchlistRow } from './watchlist';
import { backfillSignalCases } from './backfill-cases';

// Spec 076: every closed day's signal outcomes, stored once so the stats load at once.
// A change to the watchlist rules must empty `watchlist_days` so the fill recomputes them.

const DAY_MS = 86_400_000;
const FILL_EVERY_MS = 5 * 60_000;

export interface StoredSignal {
  broker: string;
  symbol: string;
  crossAt: Date;
  r: number;
  mfeR: number | null;
  riskPips: number;
  direction: string;
  d1State: string | null;
}

// A day is closed once a later day has M5 candles: its own last candle is saved by the first
// tick after the rollover (spec 025), so a Friday is complete only when the market opens again.
export function closedDays(candleDays: number[]): number[] {
  const last = Math.max(...candleDays);
  return candleDays.filter(day => day < last);
}

export function signalsOfRows(rows: WatchlistRow[]): StoredSignal[] {
  return rows.flatMap(row => row.daySignals.map(s => ({
    broker: row.broker,
    symbol: row.symbol,
    crossAt: new Date(s.crossAt),
    r: s.r,
    mfeR: s.mfeR,
    riskPips: s.riskPips,
    direction: s.direction,
    d1State: row.d1State,
  })));
}

export async function storeDay(day: number): Promise<number> {
  const signals = signalsOfRows(await getWatchlistOfDay(day));
  const date = new Date(day);
  await db.$transaction([
    db.watchlistDay.deleteMany({ where: { day: date } }),
    db.watchlistDay.create({ data: { day: date } }),
    db.watchlistDaySignal.createMany({ data: signals.map(s => ({ ...s, day: date })) }),
  ]);
  return signals.length;
}

// Days with M5 candles after `since` (the broker's midnights), oldest first.
async function candleDaysSince(since: Date | null): Promise<number[]> {
  const found = since
    ? await db.$queryRaw<{ day: Date }[]>`SELECT DISTINCT date_trunc('day', "time") AS day FROM candles WHERE timeframe = 'M5' AND "time" >= ${since} ORDER BY day`
    : await db.$queryRaw<{ day: Date }[]>`SELECT DISTINCT date_trunc('day', "time") AS day FROM candles WHERE timeframe = 'M5' ORDER BY day`;
  return found.map(f => f.day.getTime());
}

export async function missingDays(): Promise<number[]> {
  const stored = await db.watchlistDay.findMany({ select: { day: true } });
  const storedSet = new Set(stored.map(s => s.day.getTime()));
  // A full scan only on the first fill; afterwards only the days after the last stored one.
  const last = stored.reduce<number | null>((max, s) => (max === null || s.day.getTime() > max ? s.day.getTime() : max), null);
  const days = await candleDaysSince(last === null ? null : new Date(last + DAY_MS));
  return closedDays(days).filter(day => !storedSet.has(day));
}

let filling = false;

export async function fillMissingDays(): Promise<void> {
  if (filling) return;
  filling = true;
  try {
    const days = await missingDays();
    for (const [i, day] of days.entries()) {
      const count = await storeDay(day);
      console.log(`[WATCHLIST] stored ${new Date(day).toISOString().slice(0, 10)}: ${count} signals (${i + 1}/${days.length})`);
    }
  } catch (err) {
    console.error('[WATCHLIST] fill:', err instanceof Error ? err.message : String(err));
  } finally {
    filling = false;
  }
}

export function startWatchlistStore(): void {
  void backfillSignalCases().then(() => fillMissingDays());
  setInterval(() => void fillMissingDays(), FILL_EVERY_MS).unref();
}
