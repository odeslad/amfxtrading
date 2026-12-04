import { describe, it, expect, vi } from 'vitest';

vi.mock('../db/client', () => ({ db: {} }));

import { rowOf } from './watchlist';

const emas = { h1Fast: 1.4266, h1Slow: 1.4263, m5Fast: 1.4271, m5Slow: 1.4272 };

describe('rowOf', () => {
  it('gives the live distances in pips and the M5 side', () => {
    const row = rowOf({ broker: 'demo', symbol: 'USDCAD', bid: 1.4290, emas, entry: { direction: 'buy', signals: 3, armed: true, lastSignal: null, enteredAt: new Date('2026-12-02T23:40:00Z') } });
    expect(row).not.toBeNull();
    expect(row!.direction).toBe('buy');
    expect(row!.signals).toBe(3);
    expect(row!.h1FastPips).toBeGreaterThan(10);
    expect(row!.h1SlowPips).toBeGreaterThan(row!.h1FastPips);
    expect(row!.m5).toBe('favour');
    expect(row!.enteredAt).toBe('2026-12-02T23:40:00.000Z');
  });

  it('keeps M5 against while the fast EMA stays on the wrong side', () => {
    const row = rowOf({ broker: 'demo', symbol: 'USDCAD', bid: 1.4262, emas, entry: { direction: 'buy', signals: 0, armed: true, lastSignal: null, enteredAt: new Date() } });
    expect(row!.m5).toBe('against');
    expect(row!.m5GapPips).toBeLessThan(0);
  });

  it('gives no row without an entry, EMAs or a price', () => {
    expect(rowOf({ broker: 'demo', symbol: 'USDCAD', bid: 1.4, emas, entry: null })).toBeNull();
    expect(rowOf({ broker: 'demo', symbol: 'USDCAD', bid: 1.4, emas: null, entry: { direction: 'buy', signals: 0, armed: true, lastSignal: null, enteredAt: new Date() } })).toBeNull();
    expect(rowOf({ broker: 'demo', symbol: 'USDCAD', bid: 0, emas, entry: { direction: 'buy', signals: 0, armed: true, lastSignal: null, enteredAt: new Date() } })).toBeNull();
  });
});
