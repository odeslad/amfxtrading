import { describe, expect, it, vi } from 'vitest';
import type { SwingTrade } from '@prisma/client';

vi.mock('../db/client', () => ({ db: {} }));

import { parseRange, withLive } from './swing';
import { BadRequest } from '../middleware/errors';

const trade = (over: Partial<SwingTrade> = {}): SwingTrade => ({
  id: 1, broker: 'darwinex', symbol: 'EURUSD', direction: 'buy', d1Case: 'strong',
  entryAt: new Date('2026-12-01T10:00:00Z'), entryPrice: 1.1, stop: 1.09, tp: 0,
  exitAt: null, exitPrice: null, exitReason: null, r: null, mfeR: 0.5, periods: 'k', ...over,
});

describe('parseRange (spec 099)', () => {
  it('covers the whole last day', () => {
    expect(parseRange({ from: '2026-12-01', to: '2026-12-03' })).toEqual({
      gte: new Date('2026-12-01T00:00:00Z'), lt: new Date('2026-12-04T00:00:00Z'),
    });
  });

  it('rejects a missing or bad day, a reversed range and a range over a year', () => {
    expect(() => parseRange({ from: '2026-12-01' })).toThrow(BadRequest);
    expect(() => parseRange({ from: '01/12/2026', to: '2026-12-03' })).toThrow(BadRequest);
    expect(() => parseRange({ from: '2026-12-03', to: '2026-12-01' })).toThrow(BadRequest);
    expect(() => parseRange({ from: '2025-01-01', to: '2026-12-01' })).toThrow(BadRequest);
  });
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
