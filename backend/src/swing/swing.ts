import type { TickBatch } from '../bridge/pipe-reader';
import { rebuildPair } from './swing-store';

// Spec 099: the last bid of each pair, and its swing trades rebuilt a moment after each H1 close.

const REBUILD_DELAY_MS = 3_000;

interface PairLive {
  h1Time: number;
  bid: number;
}

const live = new Map<string, PairLive>();
const queue: { broker: string; symbol: string }[] = [];
let draining = false;

const keyOf = (broker: string, symbol: string): string => `${broker}|${symbol}`;

export const lastBid = (broker: string, symbol: string): number | null => live.get(keyOf(broker, symbol))?.bid ?? null;

async function drain(): Promise<void> {
  if (draining) return;
  draining = true;
  try {
    while (queue.length > 0) {
      const { broker, symbol } = queue.shift()!;
      await rebuildPair(broker, symbol).catch((err: unknown) =>
        console.error(`[SWING] rebuild ${broker} ${symbol}:`, err instanceof Error ? err.message : String(err)));
    }
  } finally {
    draining = false;
  }
}

function scheduleRebuild(broker: string, symbol: string): void {
  setTimeout(() => {
    if (!queue.some(p => p.broker === broker && p.symbol === symbol)) queue.push({ broker, symbol });
    void drain();
  }, REBUILD_DELAY_MS);
}

export function evaluateSwing(broker: string, batch: TickBatch): void {
  for (const tick of batch) {
    if (!(tick.h1_time > 0)) continue;
    const key = keyOf(broker, tick.symbol);
    const pair = live.get(key);
    if (pair && pair.h1Time !== tick.h1_time) scheduleRebuild(broker, tick.symbol);
    live.set(key, { h1Time: tick.h1_time, bid: tick.bid });
  }
}
