import type { DayTotal, PairTotal } from '../watchlist/stats/statsMath';
import type { SwingExit, SwingTrade } from './useSwingTrades';

// Spec 100: the Stats of the closed swing trades, each counted on the day it closed.

type Closed = Pick<SwingTrade, 'broker' | 'symbol' | 'exitAt' | 'exitReason' | 'r'>;

export type ExitShares = Record<SwingExit, number>;

const round2 = (value: number): number => Math.round(value * 100) / 100;

// One entry per day a trade closed on (the candles' calendar), oldest first.
export function swingDayTotals(trades: Closed[]): DayTotal[] {
  const sums = new Map<string, number>();
  for (const trade of trades) {
    if (!trade.exitAt) continue;
    const day = trade.exitAt.slice(0, 10);
    sums.set(day, (sums.get(day) ?? 0) + (trade.r ?? 0));
  }
  return [...sums.entries()].map(([day, r]) => ({ day, r: round2(r) })).sort((a, b) => a.day.localeCompare(b.day));
}

export function swingPairTotals(trades: Closed[]): PairTotal[] {
  const sums = new Map<string, PairTotal>();
  for (const trade of trades) {
    if (!trade.exitAt) continue;
    const key = `${trade.broker}|${trade.symbol}`;
    const pair = sums.get(key) ?? { broker: trade.broker, symbol: trade.symbol, r: 0 };
    sums.set(key, { ...pair, r: pair.r + (trade.r ?? 0) });
  }
  return [...sums.values()]
    .map(pair => ({ ...pair, r: round2(pair.r) }))
    .sort((a, b) => b.r - a.r || a.symbol.localeCompare(b.symbol) || a.broker.localeCompare(b.broker));
}

// The share of the closed trades that ended by stop, EMA and TP, in whole percent; null with none.
export function exitShares(trades: Closed[]): ExitShares | null {
  const counts: ExitShares = { stop: 0, ema: 0, tp: 0 };
  let total = 0;
  for (const trade of trades) {
    if (!trade.exitReason) continue;
    counts[trade.exitReason] += 1;
    total += 1;
  }
  if (total === 0) return null;
  const share = (n: number): number => Math.round((n / total) * 100);
  return { stop: share(counts.stop), ema: share(counts.ema), tp: share(counts.tp) };
}
