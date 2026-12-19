import { db } from '../db/client';
import { DATA_PROVIDERS } from '../services/data-providers';
import { getSignalsOfDay, type DaySignals } from './watchlist';
import { backfillSignalCases } from './backfill-cases';
import { getPeriods, periodsKey, type EmaPeriods } from './periods';

// Spec 076: every closed day's signal outcomes, stored once so the stats load at once.
// Spec 097: each day records the EMA periods it was computed with; new periods recompute them all.
// Spec 102: the key also carries the version of the stored rules, so a change of them recomputes once.

const RULES_VERSION = 2;
export const storeKey = (periods: EmaPeriods): string => `${periodsKey(periods)} #${RULES_VERSION}`;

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

export function storedSignalsOf(pairs: DaySignals[]): StoredSignal[] {
  return pairs.flatMap(row => row.signals.map(s => ({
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
  const periods = getPeriods();
  const signals = storedSignalsOf(await getSignalsOfDay(day, periods));
  const date = new Date(day);
  await db.$transaction([
    db.watchlistDay.deleteMany({ where: { day: date } }),
    db.watchlistDay.create({ data: { day: date, periods: storeKey(periods) } }),
    db.watchlistDaySignal.createMany({ data: signals.map(s => ({ ...s, day: date })) }),
  ]);
  return signals.length;
}

// Days with M5 candles of a real broker after `since` (the broker's midnights), oldest first.
async function candleDaysSince(since: Date | null): Promise<number[]> {
  const providers = [...DATA_PROVIDERS];
  const found = since
    ? await db.$queryRaw<{ day: Date }[]>`SELECT DISTINCT date_trunc('day', "time") AS day FROM candles WHERE timeframe = 'M5' AND broker <> ALL(${providers}) AND "time" >= ${since} ORDER BY day`
    : await db.$queryRaw<{ day: Date }[]>`SELECT DISTINCT date_trunc('day', "time") AS day FROM candles WHERE timeframe = 'M5' AND broker <> ALL(${providers}) ORDER BY day`;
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
  if (filling || run) return;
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

export interface RecomputeStatus {
  running: true;
  done: number;
  total: number;
}

let run: RecomputeStatus | null = null;
let runId = 0;
const recomputeListeners: (() => void)[] = [];

export const recomputeStatus = (): RecomputeStatus | null => run;

export function onRecomputeChange(listener: () => void): void {
  recomputeListeners.push(listener);
}

const announce = (): void => { for (const listener of recomputeListeners) listener(); };

// Every closed day replayed with `periods`, in memory; stops early (null) once `stopped` says so.
export async function computeAllDays(periods: EmaPeriods, stopped: () => boolean, progress: (done: number, total: number) => void): Promise<{ day: number; signals: StoredSignal[] }[] | null> {
  const days = closedDays(await candleDaysSince(null));
  const computed: { day: number; signals: StoredSignal[] }[] = [];
  progress(0, days.length);
  for (const [i, day] of days.entries()) {
    if (stopped()) return null;
    computed.push({ day, signals: storedSignalsOf(await getSignalsOfDay(day, periods)) });
    progress(i + 1, days.length);
  }
  return computed;
}

// Spec 097: replaces every stored day at once with the current periods; a newer call wins, and a
// failure leaves the stored days as they were.
export async function recompute(): Promise<void> {
  const id = ++runId;
  const periods = getPeriods();
  const key = storeKey(periods);
  const stopped = (): boolean => id !== runId;
  run = { running: true, done: 0, total: 0 };
  announce();
  try {
    const computed = await computeAllDays(periods, stopped, (done, total) => { if (!stopped()) run = { running: true, done, total }; });
    if (!computed || stopped()) return;
    await db.$transaction([
      db.watchlistDaySignal.deleteMany({}),
      db.watchlistDay.deleteMany({}),
      db.watchlistDay.createMany({ data: computed.map(c => ({ day: new Date(c.day), periods: key })) }),
      db.watchlistDaySignal.createMany({ data: computed.flatMap(c => c.signals.map(s => ({ ...s, day: new Date(c.day) }))) }),
    ]);
    console.log(`[WATCHLIST] recomputed ${computed.length} days with ${key}`);
  } catch (err) {
    console.error('[WATCHLIST] recompute:', err instanceof Error ? err.message : String(err));
  } finally {
    if (!stopped()) {
      run = null;
      announce();
    }
  }
}

// Days stored with other periods than the current ones, or under earlier rules, need a recompute.
export async function needsRecompute(): Promise<boolean> {
  return (await db.watchlistDay.count({ where: { periods: { not: storeKey(getPeriods()) } } })) > 0;
}

export function startWatchlistStore(): void {
  void needsRecompute()
    .then(stale => (stale ? recompute() : backfillSignalCases()))
    .then(() => fillMissingDays())
    .catch(err => console.error('[WATCHLIST] start:', err instanceof Error ? err.message : String(err)));
  setInterval(() => void fillMissingDays(), FILL_EVERY_MS).unref();
}
