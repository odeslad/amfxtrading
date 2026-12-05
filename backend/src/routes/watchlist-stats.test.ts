import { beforeEach, describe, expect, it, vi } from 'vitest';

const { db, tx } = vi.hoisted(() => {
  const tx = { watchlistStatsConfig: { findMany: vi.fn(), deleteMany: vi.fn(), update: vi.fn(), create: vi.fn() } };
  const db = {
    watchlistDay: { findMany: vi.fn() },
    watchlistDaySignal: { findMany: vi.fn() },
    watchlistStatsConfig: { findMany: vi.fn() },
    $transaction: vi.fn(async (fn: (t: typeof tx) => Promise<void>) => fn(tx)),
  };
  return { db, tx };
});
vi.mock('../db/client', () => ({ db }));
vi.mock('../config', () => ({ config: { brokers: [] } }));

import { getStats, parseConfigs, parseStatsQuery, replaceConfigs } from './watchlist-stats';
import { parseDay } from './watchlist';
import { BadRequest } from '../middleware/errors';

const BROKERS = ['darwinex', 'ftmo'];
const valid = { name: 'Darwinex 23:00', broker: 'darwinex', fromHour: 23, target: 2, rangeDays: 30 };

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

describe('parseConfigs', () => {
  it('accepts valid configs and every broker as null', () => {
    expect(parseConfigs([valid, { ...valid, name: 'All', broker: null, id: 3 }], BROKERS)).toEqual([valid, { ...valid, name: 'All', broker: null, id: 3 }]);
  });

  it('rejects bad values with 400', () => {
    expect(() => parseConfigs({}, BROKERS)).toThrow(BadRequest);
    expect(() => parseConfigs([valid, { ...valid, name: 'darwinex 23:00' }], BROKERS)).toThrow(BadRequest);
    expect(() => parseConfigs([{ ...valid, broker: 'other' }], BROKERS)).toThrow(BadRequest);
    expect(() => parseConfigs([{ ...valid, target: 2.5 }], BROKERS)).toThrow(BadRequest);
    expect(() => parseConfigs([{ ...valid, fromHour: 24 }], BROKERS)).toThrow(BadRequest);
    expect(() => parseConfigs([{ ...valid, rangeDays: 0 }], BROKERS)).toThrow(BadRequest);
  });
});

describe('replaceConfigs', () => {
  it('replaces the list: deletes the rest, updates kept ones, creates new ones', async () => {
    tx.watchlistStatsConfig.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    await replaceConfigs(7, [{ ...valid, id: 2 }, { ...valid, name: 'New' }]);
    expect(tx.watchlistStatsConfig.deleteMany).toHaveBeenCalledWith({ where: { userId: 7, id: { notIn: [2] } } });
    expect(tx.watchlistStatsConfig.update).toHaveBeenLastCalledWith({ where: { id: 2 }, data: { name: valid.name, broker: 'darwinex', fromHour: 23, target: 2, rangeDays: 30, position: 0 } });
    expect(tx.watchlistStatsConfig.create).toHaveBeenCalledWith({ data: { userId: 7, name: 'New', broker: 'darwinex', fromHour: 23, target: 2, rangeDays: 30, position: 1 } });
  });

  it('refuses an id of another user', async () => {
    tx.watchlistStatsConfig.findMany.mockResolvedValue([{ id: 1 }]);
    await expect(replaceConfigs(7, [{ ...valid, id: 9 }])).rejects.toThrow(BadRequest);
    expect(tx.watchlistStatsConfig.deleteMany).not.toHaveBeenCalled();
  });
});
