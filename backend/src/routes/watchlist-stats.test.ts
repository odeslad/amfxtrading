import { beforeEach, describe, expect, it, vi } from 'vitest';

const { db } = vi.hoisted(() => ({
  db: {
    watchlistDay: { findMany: vi.fn() },
    watchlistDaySignal: { findMany: vi.fn() },
  },
}));
vi.mock('../db/client', () => ({ db }));

import { getStats, parseStatsQuery } from './watchlist-stats';
import { parseDay } from './watchlist';
import { BadRequest } from '../middleware/errors';

beforeEach(() => vi.clearAllMocks());

describe('parseStatsQuery', () => {
  it('reads the range and an optional broker', () => {
    expect(parseStatsQuery({ from: '2026-11-05', to: '2026-12-04' }, parseDay))
      .toEqual({ from: Date.UTC(2026, 10, 5), to: Date.UTC(2026, 11, 4), broker: null });
    expect(parseStatsQuery({ from: '2026-12-04', to: '2026-12-04', broker: 'darwinex' }, parseDay).broker).toBe('darwinex');
  });

  it('rejects a missing, reversed or too long range with 400', () => {
    expect(() => parseStatsQuery({ from: '2026-11-05' }, parseDay)).toThrow(BadRequest);
    expect(() => parseStatsQuery({ from: '2026-12-05', to: '2026-12-04' }, parseDay)).toThrow(BadRequest);
    expect(() => parseStatsQuery({ from: '2025-01-01', to: '2026-12-04' }, parseDay)).toThrow(BadRequest);
    expect(() => parseStatsQuery({ from: '2026-11-05', to: '2026-12-04', broker: ['a', 'b'] }, parseDay)).toThrow(BadRequest);
  });
});

describe('getStats', () => {
  it('returns the stored days and their signals as ISO strings', async () => {
    db.watchlistDay.findMany.mockResolvedValue([{ day: new Date(Date.UTC(2026, 11, 3)) }]);
    db.watchlistDaySignal.findMany.mockResolvedValue([{ day: new Date(Date.UTC(2026, 11, 3)), broker: 'darwinex', symbol: 'EURUSD', crossAt: new Date('2026-12-03T08:00:00Z'), r: 1.2, mfeR: 2, riskPips: 5 }]);
    const stats = await getStats({ from: Date.UTC(2026, 11, 1), to: Date.UTC(2026, 11, 4), broker: 'darwinex' });
    expect(stats).toEqual({
      days: ['2026-12-03'],
      signals: [{ day: '2026-12-03', broker: 'darwinex', symbol: 'EURUSD', crossAt: '2026-12-03T08:00:00.000Z', r: 1.2, mfeR: 2, riskPips: 5 }],
    });
    expect(db.watchlistDaySignal.findMany.mock.calls[0][0].where.broker).toBe('darwinex');
  });
});
