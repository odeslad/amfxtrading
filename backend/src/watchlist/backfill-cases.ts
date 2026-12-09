import { db } from '../db/client';
import { calculateEma, type Candle } from '../indicators/ema';
import { trendOf, type Direction } from './watchlist-rules';
import { d1StateOf, type D1State } from './d1-state';
import { getPeriods, warmupCandles, warmupDays } from './periods';

// Spec 095: the days stored before the D1 state existed get each signal's direction and its
// pair's D1 state, once. A signal always goes with the H1 trend of its cross, so the trend of
// the H1 EMAs closed before it gives its direction.

const H1_MS = 3_600_000;
const DAY_MS = 86_400_000;

interface PendingSignal {
  id: number;
  day: Date;
  crossAt: Date;
}

// The trend of the H1 EMAs over the candles closed by `at`; null before the EMAs exist.
export function directionAt(h1: Candle[], fast: (number | null)[], slow: (number | null)[], at: number): Direction | null {
  let i = -1;
  for (let k = 0; k < h1.length && h1[k].time.getTime() + H1_MS <= at; k++) i = k;
  const f = fast[i];
  const s = slow[i];
  return i < 0 || f == null || s == null ? null : trendOf(f, s);
}

async function candles(broker: string, symbol: string, timeframe: string, from: number, to: number): Promise<Candle[]> {
  return db.candle.findMany({
    where: { broker, symbol, timeframe, time: { gte: new Date(from), lt: new Date(to) } },
    orderBy: { time: 'asc' },
    select: { time: true, open: true, high: true, low: true, close: true },
  });
}

async function backfillPair(broker: string, symbol: string, signals: PendingSignal[]): Promise<number> {
  const first = Math.min(...signals.map(s => s.day.getTime()));
  const last = Math.max(...signals.map(s => s.day.getTime())) + DAY_MS;
  const periods = getPeriods();
  const [h1, d1] = await Promise.all([
    candles(broker, symbol, 'H1', first - warmupCandles(periods) * H1_MS, last),
    candles(broker, symbol, 'D1', first - warmupDays(periods) * DAY_MS, last),
  ]);
  const fast = calculateEma(h1, periods.h1Fast);
  const slow = calculateEma(h1, periods.h1Slow);
  const states = new Map<number, D1State | null>();
  let filled = 0;
  for (const s of signals) {
    const direction = directionAt(h1, fast, slow, s.crossAt.getTime());
    if (!direction) continue;
    const day = s.day.getTime();
    if (!states.has(day)) states.set(day, d1StateOf(d1, day, periods));
    await db.watchlistDaySignal.update({ where: { id: s.id }, data: { direction, d1State: states.get(day) } });
    filled++;
  }
  return filled;
}

export async function backfillSignalCases(): Promise<void> {
  try {
    const pending = await db.watchlistDaySignal.findMany({
      where: { direction: null },
      select: { id: true, day: true, crossAt: true, broker: true, symbol: true },
    });
    if (pending.length === 0) return;
    const byPair = new Map<string, typeof pending>();
    for (const s of pending) byPair.set(`${s.broker}|${s.symbol}`, [...(byPair.get(`${s.broker}|${s.symbol}`) ?? []), s]);
    let filled = 0;
    for (const signals of byPair.values()) filled += await backfillPair(signals[0].broker, signals[0].symbol, signals);
    console.log(`[WATCHLIST] D1 state backfill: ${filled} of ${pending.length} stored signals`);
  } catch (err) {
    console.error('[WATCHLIST] D1 state backfill:', err instanceof Error ? err.message : String(err));
  }
}
