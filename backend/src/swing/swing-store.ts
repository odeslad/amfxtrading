import { db } from '../db/client';
import type { Candle } from '../indicators/ema';
import { SWING } from '../strategies/catalog';
import { getStrategySettings } from '../strategies/store';
import { replaySwing, type SwingSettings, type SwingTrade } from './swing-rules';

// Spec 099: each pair's swing trades, rebuilt from its whole H1 history; never patched.

const MAX_H1 = 8_000;

export const swingKey = (s: SwingSettings): string => `${s.d1Fast}/${s.d1Slow}·${s.h1Fast}/${s.h1Slow}·${s.tpStrong}/${s.tpNormal}`;

export async function getSwingSettings(): Promise<SwingSettings> {
  const s = await getStrategySettings(SWING);
  return { d1Fast: s.d1Fast, d1Slow: s.d1Slow, h1Fast: s.h1Fast, h1Slow: s.h1Slow, tpStrong: s.tpWithStrong, tpNormal: s.tpWithNormal };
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
  return trades.map(({ best: _best, ...t }) => ({ broker, symbol, ...t, periods: key }));
}

export async function computePair(broker: string, symbol: string, s: SwingSettings): Promise<SwingTrade[]> {
  const [h1, d1] = await loadPair(broker, symbol);
  return replaySwing(h1, d1, s);
}

export async function rebuildPair(broker: string, symbol: string, s?: SwingSettings): Promise<number> {
  const settings = s ?? await getSwingSettings();
  const trades = await computePair(broker, symbol, settings);
  await db.$transaction([
    db.swingTrade.deleteMany({ where: { broker, symbol } }),
    db.swingTrade.createMany({ data: rowsOf(broker, symbol, trades, swingKey(settings)) }),
  ]);
  return trades.length;
}

export async function swingPairs(): Promise<{ broker: string; symbol: string }[]> {
  return db.$queryRaw<{ broker: string; symbol: string }[]>`SELECT DISTINCT broker, symbol FROM candles WHERE timeframe = 'H1' ORDER BY broker, symbol`;
}

let runId = 0;

// Every pair rebuilt with the current settings; a newer call wins, a failing pair keeps its rows.
export async function recomputeSwing(): Promise<void> {
  const id = ++runId;
  try {
    const settings = await getSwingSettings();
    const pairs = await swingPairs();
    let trades = 0;
    for (const { broker, symbol } of pairs) {
      if (id !== runId) return;
      trades += await rebuildPair(broker, symbol, settings).catch((err: unknown) => {
        console.error(`[SWING] rebuild ${broker} ${symbol}:`, err instanceof Error ? err.message : String(err));
        return 0;
      });
    }
    console.log(`[SWING] recomputed ${pairs.length} pairs, ${trades} trades with ${swingKey(settings)}`);
  } catch (err) {
    console.error('[SWING] recompute:', err instanceof Error ? err.message : String(err));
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
