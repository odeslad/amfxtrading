import type { SwingTrade } from '@prisma/client';
import type { TickBatch } from '../bridge/pipe-reader';
import { db } from '../db/client';
import { onSwingRecomputed, rebuildPair } from './swing-store';

// Spec 099: the last bid of each pair, and its swing trades rebuilt a moment after each H1 close.
// Spec 100: the open trades stay in memory and go out with their live R when it changes.

const REBUILD_DELAY_MS = 3_000;
const LIVE_MS = 1_000;

interface PairLive {
  h1Time: number;
  bid: number;
}

const live = new Map<string, PairLive>();
const queue: { broker: string; symbol: string }[] = [];
let draining = false;
let open: SwingTrade[] = [];
let announceUpdated: () => void = () => {};

const keyOf = (broker: string, symbol: string): string => `${broker}|${symbol}`;

export const lastBid = (broker: string, symbol: string): number | null => live.get(keyOf(broker, symbol))?.bid ?? null;

const round2 = (v: number): number => Math.round(v * 100) / 100;

// The open trade at `bid`: its R now and its MFE, never below what it already reached.
export function withLive(trade: SwingTrade, bid: number | null): SwingTrade & { bid: number | null } {
  if (bid === null) return { ...trade, bid };
  const risk = Math.abs(trade.entryPrice - trade.stop);
  const r = round2((trade.direction === 'buy' ? bid - trade.entryPrice : trade.entryPrice - bid) / risk);
  return { ...trade, bid, r, mfeR: Math.max(trade.mfeR, r) };
}

type BidOf = (broker: string, symbol: string) => number | null;

// The open trades at their bids, without the bid itself: it moves on every tick, the R (0.01) does not.
export function liveOpen(trades: SwingTrade[], bidOf: BidOf): SwingTrade[] {
  return trades.map(trade => {
    const { bid: _bid, ...row } = withLive(trade, bidOf(trade.broker, trade.symbol));
    return row;
  });
}

// Sends the open trades only when they differ from the last ones sent.
export function createOpenPush(send: (trades: SwingTrade[]) => void): (trades: SwingTrade[], bidOf: BidOf) => void {
  let last = '';
  return (trades, bidOf) => {
    const rows = liveOpen(trades, bidOf);
    const encoded = JSON.stringify(rows);
    if (encoded === last) return;
    last = encoded;
    send(rows);
  };
}

async function loadOpen(): Promise<void> {
  try {
    open = await db.swingTrade.findMany({ where: { exitAt: null }, orderBy: { entryAt: 'asc' } });
  } catch (err) {
    console.error('[SWING] open trades:', err instanceof Error ? err.message : String(err));
  }
}

async function drain(): Promise<void> {
  if (draining) return;
  draining = true;
  try {
    while (queue.length > 0) {
      const { broker, symbol } = queue.shift()!;
      try {
        const rebuilt = await rebuildPair(broker, symbol);
        await loadOpen();
        if (rebuilt.closedChanged) announceUpdated();
      } catch (err) {
        console.error(`[SWING] rebuild ${broker} ${symbol}:`, err instanceof Error ? err.message : String(err));
      }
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

export function startSwingLive(sendOpen: (trades: SwingTrade[]) => void, sendUpdated: () => void): void {
  announceUpdated = sendUpdated;
  const push = createOpenPush(sendOpen);
  void loadOpen();
  onSwingRecomputed(() => void loadOpen().then(sendUpdated));
  setInterval(() => push(open, lastBid), LIVE_MS).unref();
}
