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
    expect(row!.r).toBeNull();
    expect(row!.riskPips).toBeNull();
  });

  it('gives the R, 1R and the result in pips of the last signal', () => {
    const row = rowOf({ broker: 'demo', symbol: 'AUDCAD', bid: 0.93807, emas: { h1Fast: 0.9417, h1Slow: 0.943, m5Fast: 0.9379, m5Slow: 0.9378 }, entry: { direction: 'sell', signals: 1, armed: false, enteredAt: new Date(), lastSignal: { price: 0.94348, stop: 0.94577, stopped: false, best: 0.9366 } } });
    expect(row!.riskPips).toBe(22.9);
    expect(row!.r).toBeCloseTo(2.36, 2);
    expect(row!.resultPips).toBeCloseTo(54.1, 0);
    expect(row!.mfeR).toBeCloseTo(3.0, 1);
    expect(row!.mfePips).toBeCloseTo(68.8, 0);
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
