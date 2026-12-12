import { describe, expect, it, vi } from 'vitest';

vi.mock('../db/client', () => ({ db: {} }));

import { parseRange } from './swing';
import { BadRequest } from '../middleware/errors';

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
