import { calculateEma, type Candle } from '../indicators/ema';

// Spec 073: the watchlist rules, pure. A pair joins when an M5 candle reaches the zone
// between the H1 EMA 24 and 48 while the M5 EMAs run against the H1 trend; every M5 cross
// in the trend's direction counts a signal; it leaves when the H1 EMAs cross.

export type Direction = 'buy' | 'sell';

export const H1_FAST = 24;
export const H1_SLOW = 48;
export const M5_FAST = 12;
export const M5_SLOW = 24;
export const WARMUP_CANDLES = 300;

const H1_MS = 3_600_000;

export interface WatchEntry {
  direction: Direction;
  signals: number;
  enteredAt: Date;
}

export interface ClosedEmas {
  h1Fast: number;
  h1Slow: number;
  m5Fast: number;
  m5Slow: number;
}

export interface DayReplay {
  entry: WatchEntry | null;
  emas: ClosedEmas | null;
}

export const liveEma = (prev: number, period: number, price: number): number =>
  prev + (2 / (period + 1)) * (price - prev);

export const trendOf = (fast: number, slow: number): Direction | null =>
  fast > slow ? 'buy' : fast < slow ? 'sell' : null;

export const isAgainst = (direction: Direction, m5Fast: number, m5Slow: number): boolean =>
  direction === 'buy' ? m5Fast < m5Slow : m5Fast > m5Slow;

export const touchesZone = (low: number, high: number, a: number, b: number): boolean =>
  low <= Math.max(a, b) && high >= Math.min(a, b);

// Replays the day M5 candle by M5 candle. Candles are closed and ascending, with enough
// earlier ones for the EMAs; times are candle open times on one clock (dayStart included).
export function replayDay(m5: Candle[], h1: Candle[], dayStart: number): DayReplay {
  const m5Fast = calculateEma(m5, M5_FAST);
  const m5Slow = calculateEma(m5, M5_SLOW);
  const h1Fast = calculateEma(h1, H1_FAST);
  const h1Slow = calculateEma(h1, H1_SLOW);

  let entry: WatchEntry | null = null;
  let h = -1;
  for (let i = 1; i < m5.length; i++) {
    const candle = m5[i];
    const time = candle.time.getTime();
    while (h + 1 < h1.length && h1[h + 1].time.getTime() + H1_MS <= time) h++;
    if (time < dayStart) continue;

    const fastH = h >= 0 ? h1Fast[h] : null;
    const slowH = h >= 0 ? h1Slow[h] : null;
    const fPrev = m5Fast[i - 1], sPrev = m5Slow[i - 1], fNow = m5Fast[i], sNow = m5Slow[i];
    if (fastH === null || slowH === null || fPrev === null || sPrev === null || fNow === null || sNow === null) continue;
    const trend = trendOf(fastH, slowH);

    if (entry && entry.direction !== trend) entry = null;
    if (!entry && trend && isAgainst(trend, fPrev, sPrev) && touchesZone(candle.low, candle.high, fastH, slowH)) {
      entry = { direction: trend, signals: 0, enteredAt: candle.time };
    }
    if (entry && isAgainst(entry.direction, fPrev, sPrev) && !isAgainst(entry.direction, fNow, sNow) && fNow !== sNow) {
      entry = { ...entry, signals: entry.signals + 1 };
    }
  }

  const last = (values: (number | null)[]): number | null => values[values.length - 1] ?? null;
  const emas = [last(h1Fast), last(h1Slow), last(m5Fast), last(m5Slow)];
  return {
    entry,
    emas: emas.every(v => v !== null) ? { h1Fast: emas[0]!, h1Slow: emas[1]!, m5Fast: emas[2]!, m5Slow: emas[3]! } : null,
  };
}
