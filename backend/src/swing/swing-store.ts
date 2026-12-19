import { db } from '../db/client';
import type { Candle } from '../indicators/ema';
import { getPipSize } from '../indicators/pip-size';
import { isDataProvider } from '../services/data-providers';
import { SWING } from '../strategies/catalog';
import { getStrategySettings } from '../strategies/store';
import { replaySwing, type SwingSettings, type SwingTrade } from './swing-rules';

// Spec 099: each pair's swing trades, rebuilt from its whole H1 history; never patched.

const MAX_H1 = 8_000;

// The EMA gap limits (spec 107) join the key only when set, so the rows from before them still match.
export const swingKey = (s: SwingSettings): string =>
  `${s.d1Fast}/${s.d1Slow}·${s.h1Fast}/${s.h1Slow}·${s.tpStrong}/${s.tpNormal}·${s.stop}`
  + (s.gapMin === null && s.gapMax === null ? '' : `·gap ${s.gapMin ?? ''}-${s.gapMax ?? ''}`);

export async function getSwingSettings(): Promise<SwingSettings> {
  const s = await getStrategySettings(SWING);
  return { d1Fast: s.d1Fast, d1Slow: s.d1Slow, h1Fast: s.h1Fast, h1Slow: s.h1Slow, tpStrong: s.tpWithStrong, tpNormal: s.tpWithNormal, stop: s.stopPlacement, gapMin: s.emaGapMin, gapMax: s.emaGapMax };
}

const CANDLE_FIELDS = { time: true, open: true, high: true, low: true, close: true } as const;

async function loadPair(broker: string, symbol: string): Promise<[Candle[], Candle[]]> {
  const [h1, d1] = await Promise.all([
    db.candle.findMany({ where: { broker, symbol, timeframe: 'H1' }, orderBy: { time: 'desc' }, take: MAX_H1, select: CANDLE_FIELDS }),
    db.candle.findMany({ where: { broker, symbol, timeframe: 'D1' }, orderBy: { time: 'asc' }, select: CANDLE_FIELDS }),
  ]);
  return [h1.reverse(), d1];
}

export function rowsOf(broker: string, symbol: string, trades: SwingTrade[], key: string) {
  return trades.map(({ best: _best, worst: _worst, mae: _mae, ...t }) => ({ broker, symbol, ...t, periods: key }));
}

export async function computePair(broker: string, symbol: string, s: SwingSettings): Promise<SwingTrade[]> {
  const [h1, d1] = await loadPair(broker, symbol);
  return replaySwing(h1, d1, s, getPipSize(symbol));
}

type ClosedFields = Pick<SwingTrade, 'direction' | 'd1Case' | 'entryPrice' | 'stop' | 'tp' | 'exitPrice' | 'exitReason' | 'r' | 'mfeR' | 'maeR'> & { entryAt: Date; exitAt: Date | null };

const closedSignature = (trades: ClosedFields[]): string =>
  trades
    .filter(t => t.exitAt !== null)
    .map(t => [t.entryAt.getTime(), t.exitAt?.getTime(), t.direction, t.d1Case, t.entryPrice, t.stop, t.tp, t.exitPrice, t.exitReason, t.r, t.mfeR, t.maeR].join('|'))
    .sort()
    .join(';');

// Spec 100: whether two sets of a pair's trades differ in their closed ones.
export const closedChanged = (before: ClosedFields[], after: ClosedFields[]): boolean => closedSignature(before) !== closedSignature(after);

export interface PairRebuild {
  trades: number;
  closedChanged: boolean;
}

export async function rebuildPair(broker: string, symbol: string, s?: SwingSettings): Promise<PairRebuild> {
  const settings = s ?? await getSwingSettings();
  const [trades, before] = await Promise.all([
    computePair(broker, symbol, settings),
    db.swingTrade.findMany({ where: { broker, symbol, exitAt: { not: null } } }),
  ]);
  await db.$transaction([
    db.swingTrade.deleteMany({ where: { broker, symbol } }),
    db.swingTrade.createMany({ data: rowsOf(broker, symbol, trades, swingKey(settings)) }),
  ]);
  return { trades: trades.length, closedChanged: closedChanged(before as ClosedFields[], trades) };
}

export async function swingPairs(): Promise<{ broker: string; symbol: string }[]> {
  const found = await db.$queryRaw<{ broker: string; symbol: string }[]>`SELECT DISTINCT broker, symbol FROM candles WHERE timeframe = 'H1' ORDER BY broker, symbol`;
  return found.filter(pair => !isDataProvider(pair.broker));
}

export interface SwingRecomputeStatus {
  running: true;
  done: number;    // pairs rebuilt
  total: number;
}

let runId = 0;
let run: SwingRecomputeStatus | null = null;
const recomputeListeners: (() => void)[] = [];
const statusListeners: (() => void)[] = [];

// Spec 100: how far the running recompute is, for the settings panel; null when none runs.
export const swingRecomputeStatus = (): SwingRecomputeStatus | null => run;

// Called when a recompute starts and when it stops.
export function onSwingRecomputeChange(listener: () => void): void {
  statusListeners.push(listener);
}

const announceStatus = (): void => { for (const listener of statusListeners) listener(); };

// Spec 100: called each time a recompute has rebuilt every pair.
export function onSwingRecomputed(listener: () => void): void {
  recomputeListeners.push(listener);
}

// Every pair rebuilt with the current settings; a newer call wins, a failing pair keeps its rows.
export async function recomputeSwing(): Promise<void> {
  const id = ++runId;
  run = { running: true, done: 0, total: 0 };
  announceStatus();
  try {
    const settings = await getSwingSettings();
    const pairs = await swingPairs();
    let trades = 0;
    for (const [i, { broker, symbol }] of pairs.entries()) {
      if (id !== runId) return;
      run = { running: true, done: i, total: pairs.length };
      trades += await rebuildPair(broker, symbol, settings).then(rebuilt => rebuilt.trades, (err: unknown) => {
        console.error(`[SWING] rebuild ${broker} ${symbol}:`, err instanceof Error ? err.message : String(err));
        return 0;
      });
    }
    for (const listener of recomputeListeners) listener();
    console.log(`[SWING] recomputed ${pairs.length} pairs, ${trades} trades with ${swingKey(settings)}`);
  } catch (err) {
    console.error('[SWING] recompute:', err instanceof Error ? err.message : String(err));
  } finally {
    if (id === runId) {
      run = null;
      announceStatus();
    }
  }
}

export async function needsSwingRecompute(): Promise<boolean> {
  return (await db.swingTrade.count({ where: { periods: swingKey(await getSwingSettings()) } })) === 0;
}

export function startSwingStore(): void {
  void needsSwingRecompute()
    .then(stale => (stale ? recomputeSwing() : undefined))
    .catch((err: unknown) => console.error('[SWING] start:', err instanceof Error ? err.message : String(err)));
}
