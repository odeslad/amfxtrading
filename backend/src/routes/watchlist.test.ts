import { describe, it, expect, vi } from 'vitest';

vi.mock('../db/client', () => ({ db: {} }));
vi.mock('../config', () => ({ config: { brokers: [] } }));

import { parseDay, parseDetailQuery } from './watchlist';
import { BadRequest } from '../middleware/errors';

describe('parseDetailQuery', () => {
  it('reads the broker, the pair and the day', () => {
    expect(parseDetailQuery({ broker: 'darwinex', symbol: 'GBPNZD', day: '2026-12-04' }))
      .toEqual({ broker: 'darwinex', symbol: 'GBPNZD', day: Date.UTC(2026, 11, 4) });
  });

  it('rejects a missing or malformed parameter with 400', () => {
    expect(() => parseDetailQuery({ symbol: 'GBPNZD', day: '2026-12-04' })).toThrow(BadRequest);
    expect(() => parseDetailQuery({ broker: 'darwinex', day: '2026-12-04' })).toThrow(BadRequest);
    expect(() => parseDetailQuery({ broker: 'darwinex', symbol: 'GBPNZD', day: '04/12/2026' })).toThrow(BadRequest);
  });
});

describe('parseDay', () => {
  it('reads a day, nothing when missing, and rejects a bad one with 400', () => {
    expect(parseDay('2026-12-03')).toBe(Date.UTC(2026, 11, 3));
    expect(parseDay(undefined)).toBeNull();
    expect(() => parseDay('3/12/2026')).toThrow(BadRequest);
  });
});
