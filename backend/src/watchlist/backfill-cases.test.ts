import { describe, expect, it, vi } from 'vitest';

vi.mock('../db/client', () => ({ db: {} }));

import { directionAt } from './backfill-cases';

const H1 = 3_600_000;
const h1 = [0, 1, 2, 3].map(i => ({ time: new Date(i * H1), open: 1, high: 1, low: 1, close: 1 }));

describe('directionAt (spec 095 backfill)', () => {
  it('reads the trend of the EMAs of the H1 candles closed by the cross', () => {
    const fast = [null, 1.2, 1.0, 1.0];
    const slow = [null, 1.1, 1.1, 1.1];
    expect(directionAt(h1, fast, slow, 2 * H1)).toBe('buy');
    expect(directionAt(h1, fast, slow, 3 * H1 + 60_000)).toBe('sell');
  });

  it('is null before any closed candle has both EMAs', () => {
    expect(directionAt(h1, [null, null, 1, 1], [null, null, 1, 1], 1.5 * H1)).toBeNull();
  });
});
