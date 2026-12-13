import { describe, expect, it, vi } from 'vitest';
import type { SwingTrade } from '@prisma/client';

vi.mock('../db/client', () => ({ db: {} }));

import { createOpenPush, liveOpen, withLive } from './swing';

const trade = (over: Partial<SwingTrade> = {}): SwingTrade => ({
  id: 1, broker: 'darwinex', symbol: 'EURUSD', direction: 'buy', d1Case: 'strong',
  entryAt: new Date('2026-12-01T10:00:00Z'), entryPrice: 1.1, stop: 1.09, tp: 0,
  exitAt: null, exitPrice: null, exitReason: null, r: null, mfeR: 0.5, maeR: 0, periods: 'k', ...over,
});

describe('withLive (spec 099)', () => {
  it('gives an open buy its R at the bid, the MFE never going down', () => {
    expect(withLive(trade(), 1.12)).toMatchObject({ r: 2, mfeR: 2, bid: 1.12 });
    expect(withLive(trade(), 1.095)).toMatchObject({ r: -0.5, mfeR: 0.5 });
  });

  it('mirrors a sell, and leaves the trade as stored with no bid', () => {
    expect(withLive(trade({ direction: 'sell', entryPrice: 1.1, stop: 1.11 }), 1.08)).toMatchObject({ r: 2 });
    expect(withLive(trade(), null)).toMatchObject({ r: null, mfeR: 0.5, bid: null });
  });
});

describe('live open trades (spec 100)', () => {
  const bids = (values: Record<string, number>) => (broker: string, symbol: string): number | null => values[`${broker}|${symbol}`] ?? null;

  it('gives each open trade the R of its own pair, without the bid', () => {
    const rows = liveOpen(
      [trade(), trade({ id: 2, symbol: 'GBPUSD', direction: 'sell', entryPrice: 1.3, stop: 1.31 }), trade({ id: 3, broker: 'ftmo' })],
      bids({ 'darwinex|EURUSD': 1.12, 'darwinex|GBPUSD': 1.31 }),
    );
    expect(rows.map(r => [r.id, r.r, r.mfeR])).toEqual([[1, 2, 2], [2, -1, 0.5], [3, null, 0.5]]);
    expect(rows.every(r => !('bid' in r))).toBe(true);
  });

  it('sends only when an R moves by 0.01 or the trades change', () => {
    const send = vi.fn();
    const push = createOpenPush(send);

    push([trade()], bids({ 'darwinex|EURUSD': 1.12 }));
    push([trade()], bids({ 'darwinex|EURUSD': 1.12002 }));
    expect(send).toHaveBeenCalledTimes(1);

    push([trade()], bids({ 'darwinex|EURUSD': 1.1201 }));
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[1][0]).toMatchObject([{ id: 1, r: 2.01, mfeR: 2.01 }]);

    push([trade(), trade({ id: 2, symbol: 'GBPUSD' })], bids({ 'darwinex|EURUSD': 1.1201 }));
    expect(send).toHaveBeenCalledTimes(3);

    push([], bids({}));
    push([], bids({}));
    expect(send).toHaveBeenCalledTimes(4);
    expect(send.mock.calls[3][0]).toEqual([]);
  });
});
