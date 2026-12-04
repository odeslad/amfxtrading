import type { TickBatch, TickData } from '../bridge/pipe-reader';
import { db } from '../db/client';
import type { Candle } from '../indicators/ema';
import { getPipSize } from '../indicators/pip-size';
import {
  H1_FAST, H1_SLOW, M5_FAST, M5_SLOW, WARMUP_CANDLES,
  isAgainst, liveEma, replayDay, advanceSignal, rMultiple, signalR, touchesZone, trendOf,
  type ClosedEmas, type DayReplay, type Direction, type SignalLevels, type SignalRecord, type WatchEntry,
} from './watchlist-rules';

// Spec 073: the day's watchlist. Every pair is rebuilt from its stored candles when first
// seen and after each M5 close; ticks between closes only add a pair at once and move the
// distances. The day is the broker's D1 candle (its open is 23:00 Madrid).

const M5_MS = 300_000;
const H1_MS = 3_600_000;
// The closed candle reaches the DB right after the rollover (spec 025).
const REBUILD_DELAY_MS = 3_000;
const BROADCAST_MS = 1_000;

interface PairState {
  broker: string;
  symbol: string;
  dayStart: number;
  m5Time: number;
  bid: number;
  entry: WatchEntry | null;
  emas: ClosedEmas | null;
  replayedUntil: number;
  daySignals: SignalRecord[];
}

export interface WatchlistRow {
  broker: string;
  symbol: string;
  direction: Direction;
  signals: number;
  enteredAt: string;
  h1FastPips: number;
  h1SlowPips: number;
  m5GapPips: number;
  m5: 'against' | 'favour';
  r: number | null;   // the price measured in R from the last signal; null before any signal
  riskPips: number | null;   // 1R of the last signal, in pips
  resultPips: number | null; // what the last signal has made, in pips (the R times 1R)
  mfeR: number | null;       // the furthest the last signal went in its favour, in R
  mfePips: number | null;
  dayR: number | null;       // every signal of the day added up, the last one at the current price
  daySignals: SignalOutcome[];   // what makes up dayR, for a target R chosen on screen
}

export interface SignalOutcome {
  crossAt: string;
  r: number;
  mfeR: number | null;
  riskPips: number;
}

const pairs = new Map<string, PairState>();
const queue: string[] = [];
let draining = false;

const keyOf = (broker: string, symbol: string): string => `${broker}|${symbol}`;
const round1 = (v: number): number => Math.round(v * 10) / 10;
const round2 = (v: number): number => Math.round(v * 100) / 100;

async function loadCandles(broker: string, symbol: string, timeframe: string, from: number, to?: number): Promise<Candle[]> {
  return db.candle.findMany({
    where: { broker, symbol, timeframe, time: { gte: new Date(from), ...(to === undefined ? {} : { lt: new Date(to) }) } },
    orderBy: { time: 'asc' },
    select: { time: true, open: true, high: true, low: true, close: true },
  });
}

async function rebuild(state: PairState): Promise<void> {
  const { broker, symbol, dayStart } = state;
  const [m5, h1] = await Promise.all([
    loadCandles(broker, symbol, 'M5', dayStart - WARMUP_CANDLES * M5_MS),
    loadCandles(broker, symbol, 'H1', dayStart - WARMUP_CANDLES * H1_MS),
  ]);
  if (state.dayStart !== dayStart) return;
  const replay = replayDay(m5, h1, dayStart);
  const lastClose = m5.length > 0 ? m5[m5.length - 1].time.getTime() + M5_MS : 0;
  // A live entry made after the last stored candle stays until a replay can see it.
  const liveOnly = !replay.entry && state.entry && state.entry.enteredAt.getTime() >= lastClose;
  state.entry = liveOnly ? state.entry : replay.entry;
  state.emas = replay.emas;
  state.daySignals = replay.signals;
  state.replayedUntil = lastClose;
}

async function drain(): Promise<void> {
  if (draining) return;
  draining = true;
  try {
    while (queue.length > 0) {
      const state = pairs.get(queue.shift()!);
      if (!state) continue;
      await rebuild(state).catch(err =>
        console.error(`[WATCHLIST] rebuild ${state.broker} ${state.symbol}:`, err instanceof Error ? err.message : String(err)));
    }
  } finally {
    draining = false;
  }
}

function scheduleRebuild(key: string, delayMs: number): void {
  setTimeout(() => {
    if (!queue.includes(key)) queue.push(key);
    void drain();
  }, delayMs);
}

// Between closes: a tick inside the live H1 zone, with M5 against the trend at the last
// close, adds the pair at once.
function liveEntry(state: PairState, now: Date): void {
  if (state.entry || !state.emas) return;
  const h1Fast = liveEma(state.emas.h1Fast, H1_FAST, state.bid);
  const h1Slow = liveEma(state.emas.h1Slow, H1_SLOW, state.bid);
  const trend = trendOf(h1Fast, h1Slow);
  if (!trend || !isAgainst(trend, state.emas.m5Fast, state.emas.m5Slow)) return;
  if (touchesZone(state.bid, state.bid, h1Fast, h1Slow)) state.entry = { direction: trend, signals: 0, enteredAt: now, armed: true, lastSignal: null };
}

function onTick(broker: string, tick: TickData): void {
  if (!(tick.d1_time > 0) || !(tick.m5_time > 0)) return;
  const key = keyOf(broker, tick.symbol);
  let state = pairs.get(key);
  if (!state || state.dayStart !== tick.d1_time) {
    state = { broker, symbol: tick.symbol, dayStart: tick.d1_time, m5Time: tick.m5_time, bid: tick.bid, entry: null, emas: null, replayedUntil: 0, daySignals: [] };
    pairs.set(key, state);
    scheduleRebuild(key, 0);
    return;
  }
  state.bid = tick.bid;
  const signal = state.entry?.lastSignal;
  if (state.entry && signal && !signal.stopped) state.entry.lastSignal = advanceSignal(state.entry.direction, signal, tick.bid, tick.bid);
  if (state.m5Time !== tick.m5_time) {
    state.m5Time = tick.m5_time;
    scheduleRebuild(key, REBUILD_DELAY_MS);
  }
  liveEntry(state, new Date());
}

export function evaluateWatchlist(broker: string, batch: TickBatch): void {
  for (const tick of batch) onTick(broker, tick);
}

function resultOf(entry: WatchEntry, bid: number, m5Against: boolean, pip: number): Pick<WatchlistRow, 'r' | 'riskPips' | 'resultPips' | 'mfeR' | 'mfePips'> {
  const signal = entry.lastSignal;
  const r = rOf(entry, bid, m5Against);
  const riskPips = signal ? round1(Math.abs(signal.price - signal.stop) / pip) : null;
  const mfe = signal ? rMultiple(entry.direction, signal, signal.best) : null;
  return {
    r,
    riskPips,
    resultPips: r === null || riskPips === null ? null : round1(r * riskPips),
    mfeR: mfe === null ? null : Math.round(mfe * 100) / 100,
    mfePips: mfe === null || riskPips === null ? null : round1(mfe * riskPips),
  };
}

function rOf(entry: WatchEntry, bid: number, m5Against: boolean): number | null {
  if (!entry.lastSignal) return null;
  const r = signalR(entry.direction, entry.lastSignal, bid, m5Against);
  return r === null ? null : Math.round(r * 100) / 100;
}

// Each signal at the price that ended it (a stop counts -1R), the last one at `bid`.
export function outcomesOf(signals: SignalRecord[], live: SignalLevels | null, bid: number, pip: number): SignalOutcome[] {
  return signals.map((s, i) => {
    const next = signals[i + 1];
    const recorded: SignalLevels = { price: s.price, stop: s.stop, stopped: s.stoppedAt !== null, best: s.best };
    const levels = !next && live && live.price === s.price ? live : recorded;
    const mfe = rMultiple(s.direction, levels, levels.best);
    return {
      crossAt: s.crossAt.toISOString(),
      riskPips: round1(Math.abs(s.price - s.stop) / pip),
      r: round2(signalR(s.direction, levels, next ? next.price : bid, false) ?? 0),
      mfeR: mfe === null ? null : round2(mfe),
    };
  });
}

export function dayROf(signals: SignalRecord[], live: SignalLevels | null, bid: number): number | null {
  if (signals.length === 0) return null;
  return round2(outcomesOf(signals, live, bid, 1).reduce((sum, o) => sum + o.r, 0));
}

export function rowOf(state: Pick<PairState, 'symbol' | 'broker' | 'bid' | 'entry' | 'emas'> & { daySignals?: SignalRecord[] }): WatchlistRow | null {
  const { entry, emas, bid } = state;
  if (!entry || !emas || !(bid > 0)) return null;
  const pip = getPipSize(state.symbol);
  const m5Fast = liveEma(emas.m5Fast, M5_FAST, bid);
  const m5Slow = liveEma(emas.m5Slow, M5_SLOW, bid);
  return {
    broker: state.broker,
    symbol: state.symbol,
    direction: entry.direction,
    signals: entry.signals,
    enteredAt: entry.enteredAt.toISOString(),
    h1FastPips: round1((bid - liveEma(emas.h1Fast, H1_FAST, bid)) / pip),
    h1SlowPips: round1((bid - liveEma(emas.h1Slow, H1_SLOW, bid)) / pip),
    m5GapPips: round1((m5Fast - m5Slow) / pip),
    m5: isAgainst(entry.direction, m5Fast, m5Slow) ? 'against' : 'favour',
    ...resultOf(entry, bid, isAgainst(entry.direction, m5Fast, m5Slow), pip),
    dayR: dayROf(state.daySignals ?? [], entry.lastSignal, bid),
    daySignals: outcomesOf(state.daySignals ?? [], entry.lastSignal, bid, pip),
  };
}

export function getWatchlist(): WatchlistRow[] {
  const rows: WatchlistRow[] = [];
  for (const state of pairs.values()) {
    const row = rowOf(state);
    if (row) rows.push(row);
  }
  return rows.sort((a, b) => a.broker.localeCompare(b.broker) || a.symbol.localeCompare(b.symbol));
}

export function startWatchlistBroadcast(send: (rows: WatchlistRow[]) => void): void {
  let last = '';
  setInterval(() => {
    const rows = getWatchlist();
    const encoded = JSON.stringify(rows);
    if (encoded === last) return;
    last = encoded;
    send(rows);
  }, BROADCAST_MS).unref();
}

// Spec 074: every signal of one pair on one day, replayed from the stored candles.
export interface SignalDetail {
  direction: Direction;   // the H1 trend may flip and the pair join again the other way
  crossAt: string;
  price: number;
  stop: number;
  riskPips: number;
  stoppedAt: string | null;
  open: boolean;
  mfeR: number | null;
  mfePips: number | null;
  bestAt: string;
  targetsAt: { r: number; at: string }[];
  r: number | null;
  resultPips: number | null;
}

export interface SignalDetailResult {
  hasData: boolean;
  joined: { at: string; direction: Direction } | null;
  signals: SignalDetail[];
}

const DAY_MS = 86_400_000;

// A signal's result: the price when the next signal replaced it, otherwise the current one.
export function detailOf(replay: Pick<DayReplay, 'signals' | 'joined' | 'emas'>, symbol: string, price: number | null, hasData: boolean): SignalDetailResult {
  const pip = getPipSize(symbol);
  const signals = replay.signals.map((s, i): SignalDetail => {
    const next = replay.signals[i + 1];
    const levels = { price: s.price, stop: s.stop, stopped: s.stoppedAt !== null, best: s.best };
    const at = next ? next.price : price;
    const m5Against = !next && replay.emas !== null && price !== null
      ? isAgainst(s.direction, liveEma(replay.emas.m5Fast, M5_FAST, price), liveEma(replay.emas.m5Slow, M5_SLOW, price))
      : false;
    const r = s.stoppedAt ? -1 : at === null ? null : signalR(s.direction, levels, at, m5Against);
    const riskPips = round1(Math.abs(s.price - s.stop) / pip);
    const mfe = rMultiple(s.direction, levels, s.best);
    return {
      direction: s.direction,
      crossAt: s.crossAt.toISOString(),
      price: s.price,
      stop: s.stop,
      riskPips,
      stoppedAt: s.stoppedAt?.toISOString() ?? null,
      open: !next && s.stoppedAt === null,
      mfeR: mfe === null ? null : round2(mfe),
      mfePips: mfe === null ? null : round1(mfe * riskPips),
      bestAt: s.bestAt.toISOString(),
      targetsAt: s.targetsAt.map(t => ({ r: t.r, at: t.at.toISOString() })),
      r: r === null ? null : round2(r),
      resultPips: r === null ? null : round1(round2(r) * riskPips),
    };
  });
  return {
    hasData,
    joined: replay.joined ? { at: replay.joined.at.toISOString(), direction: replay.joined.direction } : null,
    signals,
  };
}

// `day` is the broker's date (its midnight is 23:00 Madrid), on the candles' clock.
export async function getSignalDetail(broker: string, symbol: string, day: number): Promise<SignalDetailResult> {
  const dayEnd = day + DAY_MS;
  const [m5, h1] = await Promise.all([
    loadCandles(broker, symbol, 'M5', day - WARMUP_CANDLES * M5_MS, dayEnd),
    loadCandles(broker, symbol, 'H1', day - WARMUP_CANDLES * H1_MS, dayEnd),
  ]);
  const replay = replayDay(m5, h1, day, dayEnd);
  const live = pairs.get(keyOf(broker, symbol));
  const price = live && live.dayStart === day && live.bid > 0 ? live.bid : replay.lastClose;
  return detailOf(replay, symbol, price, replay.lastClose !== null);
}
