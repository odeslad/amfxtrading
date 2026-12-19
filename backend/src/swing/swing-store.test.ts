import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SwingSettings, SwingTrade } from './swing-rules';

const { db, replaySwing, getStrategySettings } = vi.hoisted(() => ({
  db: {
    candle: { findMany: vi.fn() },
    swingTrade: { deleteMany: vi.fn(), createMany: vi.fn(), count: vi.fn(), findMany: vi.fn() },
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  },
  replaySwing: vi.fn(),
  getStrategySettings: vi.fn(),
}));
vi.mock('../db/client', () => ({ db }));
vi.mock('./swing-rules', () => ({ replaySwing }));
vi.mock('../strategies/store', () => ({ getStrategySettings }));

import { needsSwingRecompute, onSwingRecomputeChange, onSwingRecomputed, rebuildPair, recomputeSwing, swingKey, swingPairs, swingRecomputeStatus } from './swing-store';

const settings = { d1Fast: 50, d1Slow: 200, h1Fast: 20, h1Slow: 50, tpWithStrong: 3, tpWithNormal: 2, stopPlacement: 'candle', emaGapMin: null, emaGapMax: null };
const KEY = '50/200·20/50·3/2·candle';

const trade: SwingTrade = {
  direction: 'buy', d1Case: 'strong', entryAt: new Date('2026-12-01T10:00:00Z'), entryPrice: 1.1, stop: 1.09, tp: 3,
  exitAt: null, exitPrice: null, exitReason: null, r: null, mfeR: 0.5, maeR: -0.2, best: 1.105, worst: 1.098, mae: 1.098,
};

beforeEach(() => {
  vi.clearAllMocks();
  getStrategySettings.mockResolvedValue(settings);
  db.candle.findMany.mockResolvedValue([]);
  db.$transaction.mockResolvedValue([]);
  db.swingTrade.findMany.mockResolvedValue([]);
});

const base: SwingSettings = { d1Fast: 50, d1Slow: 200, h1Fast: 20, h1Slow: 50, tpStrong: 3, tpNormal: 2, stop: 'candle', gapMin: null, gapMax: null };

describe('swing store (spec 099)', () => {
  it('keys the settings by EMAs and TPs', () => {
    expect(swingKey(base)).toBe(KEY);
  });

  it('adds the EMA gap limits to the key only when one is set (spec 107)', () => {
    expect(swingKey({ ...base, gapMin: 1, gapMax: 20 })).toBe(`${KEY}·gap 1-20`);
    expect(swingKey({ ...base, gapMin: 1.5 })).toBe(`${KEY}·gap 1.5-`);
    expect(swingKey({ ...base, gapMax: 20 })).toBe(`${KEY}·gap -20`);
  });

  it('replays a pair with its pip size and the limits (spec 107)', async () => {
    getStrategySettings.mockResolvedValue({ ...settings, emaGapMin: 2 });
    replaySwing.mockReturnValue([]);
    await rebuildPair('darwinex', 'USDJPY');
    expect(replaySwing.mock.calls[0][2]).toMatchObject({ gapMin: 2, gapMax: null });
    expect(replaySwing.mock.calls[0][3]).toBe(0.01);
  });

  it('replaces a pair\'s rows with its replay, newest 8 000 H1 candles in time order', async () => {
    const h1 = [{ time: new Date(2) }, { time: new Date(1) }];
    db.candle.findMany.mockResolvedValueOnce(h1).mockResolvedValueOnce([]);
    replaySwing.mockReturnValue([trade]);
    expect(await rebuildPair('darwinex', 'EURUSD')).toEqual({ trades: 1, closedChanged: false });
    expect(db.candle.findMany.mock.calls[0][0]).toMatchObject({ where: { timeframe: 'H1' }, orderBy: { time: 'desc' }, take: 8000 });
    expect(replaySwing.mock.calls[0][0].map((c: { time: Date }) => c.time.getTime())).toEqual([1, 2]);
    expect(db.swingTrade.deleteMany).toHaveBeenCalledWith({ where: { broker: 'darwinex', symbol: 'EURUSD' } });
    const { best: _best, worst: _worst, mae: _mae, ...stored } = trade;
    expect(db.swingTrade.createMany).toHaveBeenCalledWith({ data: [{ broker: 'darwinex', symbol: 'EURUSD', ...stored, periods: KEY }] });
    expect(db.$transaction).toHaveBeenCalledTimes(1);
  });

  it('tells whether a rebuild changed the pair\'s closed trades (spec 100)', async () => {
    const closed: SwingTrade = { ...trade, exitAt: new Date('2026-12-03T10:00:00Z'), exitPrice: 1.13, exitReason: 'tp', r: 3, mfeR: 3 };
    const { best: _best, worst: _worst, mae: _mae, ...storedClosed } = closed;

    replaySwing.mockReturnValue([closed, trade]);
    expect(await rebuildPair('darwinex', 'EURUSD')).toEqual({ trades: 2, closedChanged: true });
    expect(db.swingTrade.findMany).toHaveBeenCalledWith({ where: { broker: 'darwinex', symbol: 'EURUSD', exitAt: { not: null } } });

    db.swingTrade.findMany.mockResolvedValue([{ id: 7, broker: 'darwinex', symbol: 'EURUSD', ...storedClosed, periods: KEY }]);
    expect((await rebuildPair('darwinex', 'EURUSD')).closedChanged).toBe(false);

    replaySwing.mockReturnValue([{ ...closed, exitReason: 'ema', r: 2.4 }, trade]);
    expect((await rebuildPair('darwinex', 'EURUSD')).closedChanged).toBe(true);

    replaySwing.mockReturnValue([trade]);
    expect((await rebuildPair('darwinex', 'EURUSD')).closedChanged).toBe(true);
  });

  it('leaves the data providers out of the pairs (spec 112)', async () => {
    db.$queryRaw.mockResolvedValue([{ broker: 'a', symbol: 'EURUSD' }, { broker: 'forextester', symbol: 'EURUSD' }]);
    expect(await swingPairs()).toEqual([{ broker: 'a', symbol: 'EURUSD' }]);
  });

  it('announces a finished recompute once, not the one that gave way (spec 100)', async () => {
    const listener = vi.fn();
    onSwingRecomputed(listener);
    db.$queryRaw.mockResolvedValue([{ broker: 'a', symbol: 'EURUSD' }, { broker: 'a', symbol: 'GBPUSD' }]);
    replaySwing.mockReturnValue([]);
    await Promise.all([recomputeSwing(), recomputeSwing()]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('reports how far a recompute is and tells when it starts and stops (spec 100)', async () => {
    const seen: (ReturnType<typeof swingRecomputeStatus>)[] = [];
    onSwingRecomputeChange(() => seen.push(swingRecomputeStatus()));
    db.$queryRaw.mockResolvedValue([{ broker: 'a', symbol: 'EURUSD' }, { broker: 'a', symbol: 'GBPUSD' }]);
    const during: (ReturnType<typeof swingRecomputeStatus>)[] = [];
    replaySwing.mockImplementation(() => { during.push(swingRecomputeStatus()); return []; });
    await recomputeSwing();
    expect(during).toEqual([{ running: true, done: 0, total: 2 }, { running: true, done: 1, total: 2 }]);
    expect(seen).toEqual([{ running: true, done: 0, total: 0 }, null]);
    expect(swingRecomputeStatus()).toBeNull();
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
