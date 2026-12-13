import { calculateEma, type Candle } from '../indicators/ema';
import { signalStop, stopValley, type Direction } from '../watchlist/watchlist-rules';
import type { StopPlacement } from '../strategies/account-settings';
import { d1StateOf } from '../watchlist/d1-state';

// Spec 099: the swing rules, pure. On D1 and H1: a trade opens at the close of the H1 candle
// where the fast EMA crosses the slow one in the direction the D1 state allows, never against it.
// It ends at its stop, at its TP, or on an H1 close beyond the slow EMA once it has two higher
// daily lows (lower daily highs for a sell). One trade per pair at a time.

const H1_MS = 3_600_000;
const DAY_MS = 86_400_000;
const EMA_EXIT_DAYS = 2;

export interface SwingSettings {
  d1Fast: number;
  d1Slow: number;
  h1Fast: number;
  h1Slow: number;
  tpStrong: number;   // R; 0 = Off
  tpNormal: number;
  stop: StopPlacement;   // spec 106
  gapMin: number | null; // spec 107: pips; null = no limit
  gapMax: number | null;
}

// Spec 107: the largest distance between the EMAs on the side against the trade, over the
// candles from the previous cross to the one before the entry cross, in price.
export function emaGap(fast: (number | null)[], slow: (number | null)[], from: number, i: number, direction: Direction): number {
  let gap = 0;
  for (let k = from; k < i; k++) {
    const f = fast[k], s = slow[k];
    if (f === null || s === null) continue;
    gap = Math.max(gap, direction === 'buy' ? s - f : f - s);
  }
  return gap;
}

// Spec 106: the stop on the candles around the fast EMA's valley (day trading's rule), or on
// the EMA's own value there.
export function swingStop(h1: Candle[], fast: (number | null)[], from: number, i: number, direction: Direction, placement: StopPlacement): number {
  if (placement === 'candle') return signalStop(h1, fast, from, i, direction);
  return fast[stopValley(fast, from, i, direction)] ?? signalStop(h1, fast, from, i, direction);
}

export type SwingCase = 'strong' | 'normal';
export type SwingExit = 'stop' | 'tp' | 'ema';

export interface SwingTrade {
  direction: Direction;
  d1Case: SwingCase;
  entryAt: Date;
  entryPrice: number;
  stop: number;
  tp: number;
  exitAt: Date | null;
  exitPrice: number | null;
  exitReason: SwingExit | null;
  r: number | null;
  mfeR: number;
  maeR: number;   // spec 106: the furthest against before the MFE, in R (zero or negative)
  best: number;   // the furthest price in the trade's favour so far
  worst: number;  // the furthest price against it so far
  mae: number;    // the worst price seen before the candle of the current best
}

const dayOf = (time: number): number => Math.floor(time / DAY_MS) * DAY_MS;

const rOf = (trade: Pick<SwingTrade, 'direction' | 'entryPrice' | 'stop'>, price: number): number => {
  const risk = Math.abs(trade.entryPrice - trade.stop);
  return (trade.direction === 'buy' ? price - trade.entryPrice : trade.entryPrice - price) / risk;
};

// Days closed by `now`, after the entry day, whose low beat the day before (high below it for a sell).
export function improvingDays(d1: Candle[], direction: Direction, entryDay: number, now: number): number {
  let count = 0;
  for (let k = 1; k < d1.length; k++) {
    const t = d1[k].time.getTime();
    if (t <= entryDay || t + DAY_MS > now) continue;
    if (direction === 'buy' ? d1[k].low > d1[k - 1].low : d1[k].high < d1[k - 1].high) count++;
  }
  return count;
}

// The direction a D1 state allows; null with no state.
function allowedBy(state: ReturnType<typeof d1StateOf>): { direction: Direction; strong: boolean } | null {
  if (state === null) return null;
  return { direction: state === 'bull' || state === 'strong_bull' ? 'buy' : 'sell', strong: state === 'strong_bull' || state === 'strong_bear' };
}

function close(trade: SwingTrade, at: Date, price: number, reason: SwingExit, r: number): SwingTrade {
  return { ...trade, exitAt: at, exitPrice: price, exitReason: reason, r: Math.round(r * 100) / 100 };
}

// One candle after the entry: MFE and MAE first, then the stop, the TP and the EMA exit, in that order.
// MAE before MFE, as in day trading (spec 075): a new best freezes the worst seen before its candle.
function step(trade: SwingTrade, candle: Candle, slow: number | null, d1: Candle[]): SwingTrade {
  const buy = trade.direction === 'buy';
  const best = buy ? Math.max(trade.best, candle.high) : Math.min(trade.best, candle.low);
  const mae = best !== trade.best ? trade.worst : trade.mae;
  const worst = buy ? Math.min(trade.worst, candle.low) : Math.max(trade.worst, candle.high);
  const maeR = Math.min(0, Math.round(rOf(trade, mae) * 100) / 100) + 0;
  const open = { ...trade, best, worst, mae, maeR, mfeR: Math.round(rOf(trade, best) * 100) / 100 };
  if (buy ? candle.low <= trade.stop : candle.high >= trade.stop) return close(open, candle.time, trade.stop, 'stop', -1);
  if (trade.tp > 0) {
    const risk = Math.abs(trade.entryPrice - trade.stop);
    const target = buy ? trade.entryPrice + trade.tp * risk : trade.entryPrice - trade.tp * risk;
    if (buy ? candle.high >= target : candle.low <= target) return close(open, candle.time, target, 'tp', trade.tp);
  }
  const beyond = slow !== null && (buy ? candle.close < slow : candle.close > slow);
  const closedAt = candle.time.getTime() + H1_MS;
  if (beyond && improvingDays(d1, trade.direction, dayOf(trade.entryAt.getTime()), closedAt) >= EMA_EXIT_DAYS) {
    return close(open, candle.time, candle.close, 'ema', rOf(trade, candle.close));
  }
  return open;
}

export function replaySwing(h1: Candle[], d1: Candle[], s: SwingSettings, pip: number): SwingTrade[] {
  const fast = calculateEma(h1, s.h1Fast);
  const slow = calculateEma(h1, s.h1Slow);
  const trades: SwingTrade[] = [];
  let open: SwingTrade | null = null;
  let lastCross = 0;
  for (let i = 1; i < h1.length; i++) {
    const candle = h1[i];
    const pf = fast[i - 1], ps = slow[i - 1], nf = fast[i], ns = slow[i];
    const crossed = pf !== null && ps !== null && nf !== null && ns !== null && Math.sign(pf - ps) !== Math.sign(nf - ns) && nf !== ns;
    const pullbackFrom = lastCross;
    if (crossed) lastCross = i;

    if (open) {
      open = step(open, candle, slow[i], d1);
      if (open.exitAt) { trades.push(open); open = null; }
      continue;
    }
    if (!crossed) continue;
    const direction: Direction = nf! > ns! ? 'buy' : 'sell';
    const allowed = allowedBy(d1StateOf(d1, dayOf(candle.time.getTime()), s));
    if (!allowed || allowed.direction !== direction) continue;
    if (s.gapMin !== null || s.gapMax !== null) {
      const gap = emaGap(fast, slow, pullbackFrom, i, direction) / pip;
      if ((s.gapMin !== null && gap < s.gapMin) || (s.gapMax !== null && gap > s.gapMax)) continue;
    }
    const stop = swingStop(h1, fast, pullbackFrom, i, direction, s.stop);
    if (direction === 'buy' ? stop >= candle.close : stop <= candle.close) continue;
    open = {
      direction, d1Case: allowed.strong ? 'strong' : 'normal',
      entryAt: candle.time, entryPrice: candle.close, stop,
      tp: allowed.strong ? s.tpStrong : s.tpNormal,
      exitAt: null, exitPrice: null, exitReason: null, r: null, mfeR: 0, maeR: 0, best: candle.close, worst: candle.close, mae: candle.close,
    };
  }
  if (open) trades.push(open);
  return trades;
}
