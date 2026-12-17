import { calculateEma, type Candle } from '../indicators/ema';
import { DEFAULT_PERIODS, type EmaPeriods } from './periods';

// Spec 073: the watchlist rules, pure. A pair joins when an M5 candle reaches the zone
// between the H1 EMAs (24 / 48 by default, spec 097) while the M5 EMAs run against the H1 trend; every M5 cross
// in the trend's direction counts a signal, once the price has touched the zone again since
// the previous one with M5 against (spec 096); it leaves when the H1 EMAs cross.

export type Direction = 'buy' | 'sell';

export const VALLEY_REACH = 2;
// The target R the screen can pick (spec 074); each signal records when its MFE first reached each.
export const TARGET_RS = [1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const H1_MS = 3_600_000;

export interface WatchEntry {
  direction: Direction;
  signals: number;
  enteredAt: Date;
  armed: boolean;   // the zone was touched since the last signal
  lastSignal: SignalLevels | null;
}

// The last signal as a trade: entry at the cross candle's close, stop at the extreme next to
// the M5 EMA 12 valley (buy) or peak (sell) of the pullback before it.
export interface SignalLevels {
  price: number;
  stop: number;
  stopped: boolean;   // the price reached the stop after the signal
  best: number;       // the furthest price in the trade's favour before the stop (MFE)
}

// One signal of the day as the detail shows it (spec 074); times are candle open times.
export interface SignalRecord {
  direction: Direction;
  crossAt: Date;
  price: number;
  stop: number;
  stoppedAt: Date | null;
  best: number;
  bestAt: Date;
  targetsAt: { r: number; at: Date }[];
  worst: number;      // the furthest price against the trade so far
  worstAt: Date;
  mae: number;        // the furthest against before the MFE (spec 075)
  maeAt: Date;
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
  signals: SignalRecord[];
  joined: { at: Date; direction: Direction } | null;   // the day's first entry
  lastClose: number | null;
}

export const liveEma = (prev: number, period: number, price: number): number =>
  prev + (2 / (period + 1)) * (price - prev);

export const trendOf = (fast: number, slow: number): Direction | null =>
  fast > slow ? 'buy' : fast < slow ? 'sell' : null;

export const isAgainst = (direction: Direction, m5Fast: number, m5Slow: number): boolean =>
  direction === 'buy' ? m5Fast < m5Slow : m5Fast > m5Slow;

export const touchesZone = (low: number, high: number, a: number, b: number): boolean =>
  low <= Math.max(a, b) && high >= Math.min(a, b);

interface TrackedSignal { direction: Direction; levels: SignalLevels }

interface M5Pair { fPrev: number; sPrev: number; fNow: number; sNow: number }

function stepEntry(entry: WatchEntry | null, trend: Direction | null, touched: boolean, against: typeof isAgainst, m5: M5Pair, time: Date): WatchEntry | null {
  let next: WatchEntry | null = entry && entry.direction === trend ? entry : null;
  if (next && touched && against(next.direction, m5.fNow, m5.sNow)) next = { ...next, armed: true };
  if (!next && trend && touched && against(trend, m5.fPrev, m5.sPrev)) next = { direction: trend, signals: 0, enteredAt: time, armed: true, lastSignal: null };
  if (next && next.armed && against(next.direction, m5.fPrev, m5.sPrev) && !against(next.direction, m5.fNow, m5.sNow) && m5.fNow !== m5.sNow) {
    next = { ...next, signals: next.signals + 1, armed: false };
  }
  return next;
}

// The candle of the last fast EMA valley (buy) or peak (sell) before the signal at candle i,
// after the last cross against the trend; with no turn in that stretch, its lowest (highest) EMA.
export function stopValley(fast: (number | null)[], from: number, i: number, direction: Direction): number {
  const deeper = (a: number, b: number): boolean => (direction === 'buy' ? a < b : a > b);
  let valley = -1;
  for (let k = i - 1; k > from && valley < 0; k--) {
    const v = fast[k], before = fast[k - 1], after = fast[k + 1];
    if (v !== null && before !== null && after !== null && deeper(v, before) && !deeper(after, v)) valley = k;
  }
  if (valley < 0) {
    valley = i;
    for (let k = from; k <= i; k++) {
      const v = fast[k], best = fast[valley];
      if (v !== null && best !== null && deeper(v, best)) valley = k;
    }
  }
  return valley;
}

// Stop of a signal at candle i: the extreme within VALLEY_REACH candles of its stopValley.
export function signalStop(m5: Candle[], fast: (number | null)[], from: number, i: number, direction: Direction): number {
  const valley = stopValley(fast, from, i, direction);
  const lo = Math.max(0, valley - VALLEY_REACH), hi = Math.min(i, valley + VALLEY_REACH);
  let stop = direction === 'buy' ? m5[lo].low : m5[lo].high;
  for (let k = lo + 1; k <= hi; k++) stop = direction === 'buy' ? Math.min(stop, m5[k].low) : Math.max(stop, m5[k].high);
  return stop;
}

// R of a price against a signal: positive when it moved in the trade's favour.
export function rMultiple(direction: Direction, levels: SignalLevels, price: number): number | null {
  const risk = Math.abs(levels.price - levels.stop);
  if (risk === 0) return null;
  return (direction === 'buy' ? price - levels.price : levels.price - price) / risk;
}

// A candle (or a tick, low = high) after the signal: it moves the MFE, then may reach the stop.
export function advanceSignal(direction: Direction, levels: SignalLevels, low: number, high: number): SignalLevels {
  const best = direction === 'buy' ? Math.max(levels.best, high) : Math.min(levels.best, low);
  return { ...levels, best, stopped: reachesStop(direction, levels.stop, low, high) };
}

export function reachedTargets(direction: Direction, levels: SignalLevels, known: SignalRecord['targetsAt'], time: Date): SignalRecord['targetsAt'] {
  const mfe = rMultiple(direction, levels, levels.best);
  const fresh = TARGET_RS.filter(r => mfe !== null && mfe >= r && !known.some(k => k.r === r)).map(r => ({ r, at: time }));
  return fresh.length > 0 ? [...known, ...fresh] : known;
}

// MAE before MFE: a new best freezes the worst seen before its candle; then this candle's
// adverse extreme joins the running worst.
export function trackAdverse(direction: Direction, record: Pick<SignalRecord, 'worst' | 'worstAt' | 'mae' | 'maeAt'>, candle: Pick<Candle, 'low' | 'high' | 'time'>, bestMoved: boolean): Pick<SignalRecord, 'worst' | 'worstAt' | 'mae' | 'maeAt'> {
  const mae = bestMoved ? record.worst : record.mae;
  const maeAt = bestMoved ? record.worstAt : record.maeAt;
  const extreme = direction === 'buy' ? candle.low : candle.high;
  const worse = direction === 'buy' ? extreme < record.worst : extreme > record.worst;
  return { mae, maeAt, worst: worse ? extreme : record.worst, worstAt: worse ? candle.time : record.worstAt };
}

export const reachesStop = (direction: Direction, stop: number, low: number, high: number): boolean =>
  direction === 'buy' ? low <= stop : high >= stop;

// The R shown for a signal: -1 once its stop was reached while M5 is still with the trend,
// nothing once M5 turned against it again (wait for the next signal).
export function signalR(direction: Direction, levels: SignalLevels, price: number, m5Against: boolean): number | null {
  if (levels.stopped || reachesStop(direction, levels.stop, price, price)) return m5Against ? null : -1;
  return rMultiple(direction, levels, price);
}

// Replays the day M5 candle by M5 candle. Candles are closed and ascending, with enough
// earlier ones for the EMAs; times are candle open times on one clock (dayStart included).
export function replayDay(m5: Candle[], h1: Candle[], dayStart: number, dayEnd = Infinity, periods: EmaPeriods = DEFAULT_PERIODS): DayReplay {
  const m5Fast = calculateEma(m5, periods.m5Fast);
  const m5Slow = calculateEma(m5, periods.m5Slow);
  const h1Fast = calculateEma(h1, periods.h1Fast);
  const h1Slow = calculateEma(h1, periods.h1Slow);

  let entry: WatchEntry | null = null;
  let h = -1;
  let lastCross = 0;
  let lastClose: number | null = null;
  let joined: DayReplay['joined'] = null;
  const signals: SignalRecord[] = [];
  // Spec 102: the last signal is followed to the end of the day, also once the pair has left the list.
  let tracked: TrackedSignal | null = null;
  for (let i = 1; i < m5.length; i++) {
    const candle = m5[i];
    const time = candle.time.getTime();
    if (time >= dayEnd) break;
    while (h + 1 < h1.length && h1[h + 1].time.getTime() + H1_MS <= time) h++;
    const pf = m5Fast[i - 1], ps = m5Slow[i - 1], nf = m5Fast[i], ns = m5Slow[i];
    const crossedHere = pf !== null && ps !== null && nf !== null && ns !== null && Math.sign(pf - ps) !== Math.sign(nf - ns);
    const pullbackFrom = lastCross;
    if (crossedHere) lastCross = i;
    if (time < dayStart) continue;
    lastClose = candle.close;

    const fastH = h >= 0 ? h1Fast[h] : null;
    const slowH = h >= 0 ? h1Slow[h] : null;
    const fPrev = m5Fast[i - 1], sPrev = m5Slow[i - 1], fNow = m5Fast[i], sNow = m5Slow[i];
    if (fastH === null || slowH === null || fPrev === null || sPrev === null || fNow === null || sNow === null) continue;
    const trend = trendOf(fastH, slowH);

    const touched = touchesZone(candle.low, candle.high, fastH, slowH);
    if (tracked && !tracked.levels.stopped) {
      const direction: Direction = tracked.direction;
      const open: SignalLevels = tracked.levels;
      const next: SignalLevels = advanceSignal(direction, open, candle.low, candle.high);
      tracked = { direction, levels: next };
      if (entry?.lastSignal) entry = { ...entry, lastSignal: next };
      const record = signals[signals.length - 1];
      if (record) signals[signals.length - 1] = {
        ...record,
        best: next.best,
        bestAt: next.best !== open.best ? candle.time : record.bestAt,
        targetsAt: reachedTargets(direction, next, record.targetsAt, candle.time),
        ...trackAdverse(direction, record, candle, next.best !== open.best),
        stoppedAt: next.stopped ? candle.time : null,
      };
    }
    const before = entry?.signals ?? 0;
    entry = stepEntry(entry, trend, touched, isAgainst, { fPrev, sPrev, fNow, sNow }, candle.time);
    if (entry && !joined) joined = { at: entry.enteredAt, direction: entry.direction };
    if (entry && entry.signals > before) {
      const stop = signalStop(m5, m5Fast, pullbackFrom, i, entry.direction);
      tracked = { direction: entry.direction, levels: { price: candle.close, stop, stopped: false, best: candle.close } };
      entry = { ...entry, lastSignal: tracked.levels };
      signals.push({ direction: entry.direction, crossAt: candle.time, price: candle.close, stop, stoppedAt: null, best: candle.close, bestAt: candle.time, targetsAt: [], worst: candle.close, worstAt: candle.time, mae: candle.close, maeAt: candle.time });
    }
  }

  const last = (values: (number | null)[]): number | null => values[values.length - 1] ?? null;
  const emas = [last(h1Fast), last(h1Slow), last(m5Fast), last(m5Slow)];
  return {
    entry,
    signals,
    joined,
    lastClose,
    emas: emas.every(v => v !== null) ? { h1Fast: emas[0]!, h1Slow: emas[1]!, m5Fast: emas[2]!, m5Slow: emas[3]! } : null,
  };
}
