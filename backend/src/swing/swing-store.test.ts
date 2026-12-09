import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SwingTrade } from './swing-rules';

const { db, replaySwing, getStrategySettings } = vi.hoisted(() => ({
  db: {
    candle: { findMany: vi.fn() },
    swingTrade: { deleteMany: vi.fn(), createMany: vi.fn(), count: vi.fn() },
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  },
  replaySwing: vi.fn(),
  getStrategySettings: vi.fn(),
}));
vi.mock('../db/client', () => ({ db }));
vi.mock('./swing-rules', () => ({ replaySwing }));
vi.mock('../strategies/store', () => ({ getStrategySettings }));

import { needsSwingRecompute, rebuildPair, recomputeSwing, swingKey } from './swing-store';

const settings = { d1Fast: 50, d1Slow: 200, h1Fast: 20, h1Slow: 50, tpWithStrong: 3, tpWithNormal: 2 };
const KEY = '50/200·20/50·3/2';

const trade: SwingTrade = {
  direction: 'buy', d1Case: 'strong', entryAt: new Date('2026-12-01T10:00:00Z'), entryPrice: 1.1, stop: 1.09, tp: 3,
  exitAt: null, exitPrice: null, exitReason: null, r: null, mfeR: 0.5, best: 1.105,
};

beforeEach(() => {
  vi.clearAllMocks();
  getStrategySettings.mockResolvedValue(settings);
  db.candle.findMany.mockResolvedValue([]);
  db.$transaction.mockResolvedValue([]);
});

describe('swing store (spec 099)', () => {
  it('keys the settings by EMAs and TPs', () => {
    expect(swingKey({ d1Fast: 50, d1Slow: 200, h1Fast: 20, h1Slow: 50, tpStrong: 3, tpNormal: 2 })).toBe(KEY);
  });

  it('replaces a pair\'s rows with its replay, newest 8 000 H1 candles in time order', async () => {
    const h1 = [{ time: new Date(2) }, { time: new Date(1) }];
    db.candle.findMany.mockResolvedValueOnce(h1).mockResolvedValueOnce([]);
    replaySwing.mockReturnValue([trade]);
    expect(await rebuildPair('darwinex', 'EURUSD')).toBe(1);
    expect(db.candle.findMany.mock.calls[0][0]).toMatchObject({ where: { timeframe: 'H1' }, orderBy: { time: 'desc' }, take: 8000 });
    expect(replaySwing.mock.calls[0][0].map((c: { time: Date }) => c.time.getTime())).toEqual([1, 2]);
    expect(db.swingTrade.deleteMany).toHaveBeenCalledWith({ where: { broker: 'darwinex', symbol: 'EURUSD' } });
    const { best: _best, ...stored } = trade;
    expect(db.swingTrade.createMany).toHaveBeenCalledWith({ data: [{ broker: 'darwinex', symbol: 'EURUSD', ...stored, periods: KEY }] });
    expect(db.$transaction).toHaveBeenCalledTimes(1);
  });

  it('recomputes every pair, a failing pair kept as it was', async () => {
    db.$queryRaw.mockResolvedValue([{ broker: 'a', symbol: 'EURUSD' }, { broker: 'a', symbol: 'GBPUSD' }]);
    replaySwing.mockImplementationOnce(() => { throw new Error('invalid page'); }).mockReturnValue([trade]);
    await recomputeSwing();
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(db.swingTrade.deleteMany).toHaveBeenCalledWith({ where: { broker: 'a', symbol: 'GBPUSD' } });
  });

  it('gives way to a newer recompute', async () => {
    db.$queryRaw.mockResolvedValue([{ broker: 'a', symbol: 'EURUSD' }, { broker: 'a', symbol: 'GBPUSD' }]);
    replaySwing.mockReturnValue([]);
    await Promise.all([recomputeSwing(), recomputeSwing()]);
    expect(db.$transaction).toHaveBeenCalledTimes(2);
  });

  it('asks for a recompute when no row has the current key', async () => {
    db.swingTrade.count.mockResolvedValueOnce(0).mockResolvedValueOnce(5);
    expect(await needsSwingRecompute()).toBe(true);
    expect(await needsSwingRecompute()).toBe(false);
    expect(db.swingTrade.count).toHaveBeenCalledWith({ where: { periods: KEY } });
  });
});
