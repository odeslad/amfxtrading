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

import { brokerClock, isClosed, missingDays, signalsOfRows, storeDay } from './watchlist-store';

const DAY = Date.UTC(2026, 11, 3);
const DAY_MS = 86_400_000;

const row = (symbol: string, signals: WatchlistRow['daySignals']): WatchlistRow => ({
  broker: 'darwinex', symbol, daySignals: signals,
} as WatchlistRow);

beforeEach(() => vi.clearAllMocks());

describe('brokerClock', () => {
  it('reads the Athens wall clock as UTC', () => {
    expect(brokerClock(new Date(Date.UTC(2026, 11, 3, 22, 0)))).toBe(Date.UTC(2026, 11, 4, 0, 0));
    expect(brokerClock(new Date(Date.UTC(2026, 6, 3, 21, 0)))).toBe(Date.UTC(2026, 6, 4, 0, 0));
  });
});

describe('isClosed', () => {
  it('waits for the margin after the day ends', () => {
    expect(isClosed(DAY, DAY + DAY_MS)).toBe(false);
    expect(isClosed(DAY, DAY + DAY_MS + 10 * 60_000)).toBe(true);
  });
});

describe('signalsOfRows', () => {
  it('flattens every signal of every pair', () => {
    const signals = signalsOfRows([
      row('EURUSD', [{ crossAt: '2026-12-03T08:00:00.000Z', r: -1, mfeR: 0.4, riskPips: 6 }, { crossAt: '2026-12-03T09:00:00.000Z', r: 2.1, mfeR: 2.5, riskPips: 5 }]),
      row('USDCAD', []),
    ]);
    expect(signals).toEqual([
      { broker: 'darwinex', symbol: 'EURUSD', crossAt: new Date('2026-12-03T08:00:00.000Z'), r: -1, mfeR: 0.4, riskPips: 6 },
      { broker: 'darwinex', symbol: 'EURUSD', crossAt: new Date('2026-12-03T09:00:00.000Z'), r: 2.1, mfeR: 2.5, riskPips: 5 },
    ]);
  });
});

describe('storeDay', () => {
  it('stores the signals of the past-day list, replacing the day', async () => {
    getWatchlistOfDay.mockResolvedValue([row('EURUSD', [{ crossAt: '2026-12-03T08:00:00.000Z', r: 1.5, mfeR: null, riskPips: 4 }])]);
    expect(await storeDay(DAY)).toBe(1);
    expect(getWatchlistOfDay).toHaveBeenCalledWith(DAY);
    expect(db.watchlistDay.deleteMany).toHaveBeenCalledWith({ where: { day: new Date(DAY) } });
    expect(db.watchlistDay.create).toHaveBeenCalledWith({ data: { day: new Date(DAY) } });
    expect(db.watchlistDaySignal.createMany).toHaveBeenCalledWith({ data: [
      { day: new Date(DAY), broker: 'darwinex', symbol: 'EURUSD', crossAt: new Date('2026-12-03T08:00:00.000Z'), r: 1.5, mfeR: null, riskPips: 4 },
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
    expect(await missingDays(DAY + DAY_MS + 3_600_000)).toEqual([DAY - DAY_MS, DAY]);
  });

  it('only looks after the last stored day', async () => {
    db.watchlistDay.findMany.mockResolvedValue([{ day: new Date(DAY - DAY_MS) }]);
    db.$queryRaw.mockResolvedValue([{ day: new Date(DAY) }]);
    expect(await missingDays(DAY + 2 * DAY_MS)).toEqual([DAY]);
    expect(db.$queryRaw.mock.calls[0]).toContainEqual(new Date(DAY));
  });
});
