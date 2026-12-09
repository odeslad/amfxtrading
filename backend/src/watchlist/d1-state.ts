import { calculateEma, type Candle } from '../indicators/ema';
import type { Direction } from './watchlist-rules';

// Spec 095: the daily trend of a pair on a day, read from its last closed D1 candle, and a
// signal's case against it, which picks one of the strategy's four TPs.

export const D1_FAST = 50;
export const D1_SLOW = 200;
// Enough closed days for the slow EMA to settle; the calendar span adds the weekends.
export const D1_WARMUP_DAYS = 600;

export type D1State = 'strong_bull' | 'bull' | 'bear' | 'strong_bear';
export type TpCase = 'with_strong' | 'with_normal' | 'counter_normal' | 'counter_strong';

export interface CaseTps {
  tpWithStrong: number;
  tpWithNormal: number;
  tpCounterNormal: number;
  tpCounterStrong: number;
}

export function stateOf(close: number, fast: number, slow: number): D1State {
  if (close > fast) return close > slow ? 'strong_bull' : 'bull';
  return close < slow ? 'strong_bear' : 'bear';
}

// The state on `dayStart`: the D1 candles before it, the last one being the day just closed.
export function d1StateOf(d1: Candle[], dayStart: number): D1State | null {
  const closed = d1.filter(c => c.time.getTime() < dayStart);
  if (closed.length < D1_SLOW) return null;
  const fast = calculateEma(closed, D1_FAST).at(-1);
  const slow = calculateEma(closed, D1_SLOW).at(-1);
  if (fast == null || slow == null) return null;
  return stateOf(closed[closed.length - 1].close, fast, slow);
}

export function caseOf(direction: Direction, state: D1State | null): TpCase {
  if (state === null) return 'with_normal';
  const bullish = state === 'bull' || state === 'strong_bull';
  const strong = state === 'strong_bull' || state === 'strong_bear';
  const withTrend = (direction === 'buy') === bullish;
  if (withTrend) return strong ? 'with_strong' : 'with_normal';
  return strong ? 'counter_strong' : 'counter_normal';
}

export function tpOf(tps: CaseTps, tpCase: TpCase): number {
  switch (tpCase) {
    case 'with_strong': return tps.tpWithStrong;
    case 'with_normal': return tps.tpWithNormal;
    case 'counter_normal': return tps.tpCounterNormal;
    case 'counter_strong': return tps.tpCounterStrong;
  }
}

export const isD1State = (value: unknown): value is D1State =>
  value === 'strong_bull' || value === 'bull' || value === 'bear' || value === 'strong_bear';
