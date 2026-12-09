import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WatchlistRow } from './watchlist';

const { db, getWatchlistOfDay } = vi.hoisted(() => ({
  db: {
    watchlistDay: { findMany: vi.fn(), deleteMany: vi.fn(), create: vi.fn() },
    watchlistDaySignal: { createMany: vi.fn() },
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  },
  getWatchlistOfDay: vi.fn(),
}));
vi.mock('../db/client', () => ({ db }));
vi.mock('./watchlist', () => ({ getWatchlistOfDay }));

import { closedDays, missingDays, signalsOfRows, storeDay } from './watchlist-store';

const DAY = Date.UTC(2026, 11, 3);
const DAY_MS = 86_400_000;

const row = (symbol: string, signals: WatchlistRow['daySignals']): WatchlistRow => ({
  broker: 'darwinex', symbol, daySignals: signals, d1State: 'bull',
} as WatchlistRow);

beforeEach(() => vi.clearAllMocks());

describe('closedDays', () => {
  it('keeps every day but the last one with candles', () => {
    expect(closedDays([DAY - DAY_MS, DAY, DAY + 3 * DAY_MS])).toEqual([DAY - DAY_MS, DAY]);
  });

  it('keeps a Friday open until the next trading day has candles', () => {
    expect(closedDays([DAY])).toEqual([]);
    expect(closedDays([])).toEqual([]);
  });
});

describe('signalsOfRows', () => {
  it('flattens every signal of every pair', () => {
    const signals = signalsOfRows([
      row('EURUSD', [{ direction: 'buy', crossAt: '2026-12-03T08:00:00.000Z', r: -1, mfeR: 0.4, riskPips: 6 }, { direction: 'buy', crossAt: '2026-12-03T09:00:00.000Z', r: 2.1, mfeR: 2.5, riskPips: 5 }]),
      row('USDCAD', []),
    ]);
    expect(signals).toEqual([
      { broker: 'darwinex', symbol: 'EURUSD', crossAt: new Date('2026-12-03T08:00:00.000Z'), r: -1, mfeR: 0.4, riskPips: 6, direction: 'buy', d1State: 'bull' },
      { broker: 'darwinex', symbol: 'EURUSD', crossAt: new Date('2026-12-03T09:00:00.000Z'), r: 2.1, mfeR: 2.5, riskPips: 5, direction: 'buy', d1State: 'bull' },
    ]);
  });
});

describe('storeDay', () => {
  it('stores the signals of the past-day list, replacing the day', async () => {
    getWatchlistOfDay.mockResolvedValue([row('EURUSD', [{ direction: 'buy', crossAt: '2026-12-03T08:00:00.000Z', r: 1.5, mfeR: null, riskPips: 4 }])]);
    expect(await storeDay(DAY)).toBe(1);
    expect(getWatchlistOfDay).toHaveBeenCalledWith(DAY);
    expect(db.watchlistDay.deleteMany).toHaveBeenCalledWith({ where: { day: new Date(DAY) } });
    expect(db.watchlistDay.create).toHaveBeenCalledWith({ data: { day: new Date(DAY) } });
    expect(db.watchlistDaySignal.createMany).toHaveBeenCalledWith({ data: [
      { day: new Date(DAY), broker: 'darwinex', symbol: 'EURUSD', crossAt: new Date('2026-12-03T08:00:00.000Z'), r: 1.5, mfeR: null, riskPips: 4, direction: 'buy', d1State: 'bull' },
    ] });
    expect(db.$transaction).toHaveBeenCalledTimes(1);
  });

  it('marks a day with no signals as stored', async () => {
    getWatchlistOfDay.mockResolvedValue([]);
    expect(await storeDay(DAY)).toBe(0);
    expect(db.watchlistDay.create).toHaveBeenCalledWith({ data: { day: new Date(DAY) } });
    expect(db.watchlistDaySignal.createMany).toHaveBeenCalledWith({ data: [] });
  });
});

describe('missingDays', () => {
  it('returns the closed days not stored yet, oldest first', async () => {
    db.watchlistDay.findMany.mockResolvedValue([]);
    db.$queryRaw.mockResolvedValue([DAY - DAY_MS, DAY, DAY + DAY_MS].map(d => ({ day: new Date(d) })));
    expect(await missingDays()).toEqual([DAY - DAY_MS, DAY]);
  });

  it('only looks after the last stored day', async () => {
    db.watchlistDay.findMany.mockResolvedValue([{ day: new Date(DAY - DAY_MS) }]);
    db.$queryRaw.mockResolvedValue([{ day: new Date(DAY) }, { day: new Date(DAY + 3 * DAY_MS) }]);
    expect(await missingDays()).toEqual([DAY]);
    expect(db.$queryRaw.mock.calls[0]).toContainEqual(new Date(DAY));
  });
});
