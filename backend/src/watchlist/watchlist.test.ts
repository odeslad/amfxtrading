import { describe, it, expect, vi } from 'vitest';

vi.mock('../db/client', () => ({ db: {} }));

import { dayROf, daySignalsOf, detailOf, isActive, outcomesOf, rowOf } from './watchlist';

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

describe('detailOf', () => {
  const t = (h: number, m: number): Date => new Date(Date.UTC(2026, 11, 3, h, m));
  const sell = { direction: 'sell' as const, stoppedAt: null, targetsAt: [], worst: 0, worstAt: new Date(0), mae: 0, maeAt: new Date(0) };
  const replay = {
    joined: { at: t(2, 10), direction: 'sell' as const },
    emas: { h1Fast: 0.9417, h1Slow: 0.943, m5Fast: 0.9379, m5Slow: 0.9378 },
    signals: [
      { ...sell, crossAt: t(3, 30), price: 0.94348, stop: 0.94577, best: 0.9366, bestAt: t(9, 35) },
      { ...sell, crossAt: t(6, 15), price: 0.94102, stop: 0.94196, best: 0.9399, bestAt: t(6, 40), stoppedAt: t(7, 5) },
      { ...sell, crossAt: t(10, 50), price: 0.93902, stop: 0.93981, best: 0.9366, bestAt: t(12, 5) },
    ],
  };

  it('gives every signal with its 1R, MFE and result, and marks the open one', () => {
    const { joined, signals, hasData } = detailOf(replay, 'AUDCAD', 0.93807, true);
    expect(hasData).toBe(true);
    expect(joined).toEqual({ at: '2026-12-03T02:10:00.000Z', direction: 'sell' });
    expect(signals).toHaveLength(3);
    expect(signals[0].riskPips).toBe(22.9);
    expect(signals[0].r).toBeCloseTo(1.07, 2);
    expect(signals[1].r).toBe(-1);
    expect(signals[1].stoppedAt).toBe('2026-12-03T07:05:00.000Z');
    expect(signals.map(s => s.open)).toEqual([false, false, true]);
    expect(signals[2].r).toBeCloseTo(1.2, 1);
    expect(signals[2].mfeR).toBeCloseTo(3.06, 2);
  });

  it('gives a stopped last signal -1R even with M5 against again', () => {
    const stopped = { ...replay, signals: [{ ...replay.signals[1], stoppedAt: t(7, 5) }] };
    const [signal] = detailOf(stopped, 'AUDCAD', 0.9425, true).signals;
    expect(signal.r).toBe(-1);
    expect(signal.resultPips).toBe(-9.4);
  });

  it('says there is no data and no entry for an empty day', () => {
    expect(detailOf({ joined: null, emas: null, signals: [] }, 'AUDCAD', null, false)).toEqual({ hasData: false, d1State: null, joined: null, signals: [] });
  });
});

describe('dayROf', () => {
  const t = (h: number): Date => new Date(Date.UTC(2026, 11, 4, h));
  const buy = { direction: 'buy' as const, stoppedAt: null, bestAt: t(0), targetsAt: [], worst: 0, worstAt: new Date(0), mae: 0, maeAt: new Date(0) };
  const signals = [
    { ...buy, crossAt: t(0), price: 2.00561, stop: 2.00456, best: 2.0077, stoppedAt: t(2) },
    { ...buy, crossAt: t(3), price: 2.00722, stop: 2.00384, best: 2.0082 },
    { ...buy, crossAt: t(6), price: 2.00665, stop: 2.00435, best: 2.0146 },
  ];

  it('adds a stop as -1R, a replaced signal at the next entry and the last at the price', () => {
    // -1 + (2.00665 - 2.00722) / 0.00338 + (2.0119 - 2.00665) / 0.0023
    expect(dayROf(signals, null, 2.0119)).toBeCloseTo(-1 - 0.17 + 2.28, 1);
  });

  it('counts the last signal as -1R once its live stop was reached', () => {
    const live = { price: 2.00665, stop: 2.00435, stopped: true, best: 2.0146 };
    expect(dayROf(signals, live, 2.03)).toBeCloseTo(-1 - 0.17 - 1, 1);
  });

  it('gives each signal R and MFE for an on-screen target', () => {
    const outcomes = outcomesOf(signals, null, 2.0119, 0.0001);
    expect(outcomes.map(o => o.r)).toEqual([-1, -0.17, 2.28]);
    expect(outcomes[0].mfeR).toBeCloseTo(1.99, 1);
    expect(outcomes[1].riskPips).toBe(33.8);
    expect(outcomes[2].crossAt).toBe('2026-12-04T06:00:00.000Z');
    expect(outcomes[2].mfeR).toBeCloseTo(3.46, 1);
  });

  it('gives nothing before any signal', () => {
    expect(dayROf([], null, 2.0)).toBeNull();
  });
});

describe('daySignalsOf', () => {
  const at = new Date('2026-12-08T08:35:00.000Z');
  const stopped = { direction: 'sell' as const, crossAt: at, price: 160.472, stop: 160.63, stoppedAt: new Date('2026-12-08T09:10:00.000Z'), best: 160.4, bestAt: at, targetsAt: [], worst: 160.63, worstAt: at, mae: 160.472, maeAt: at };

  it('keeps the signals of a pair that is no longer in the list at the close (spec 102)', () => {
    const pair = daySignalsOf({ broker: 'demo', symbol: 'USDJPY', replay: { entry: null, emas: null, signals: [stopped], joined: null, lastClose: 160.9 }, lastClose: 160.9, d1State: 'bull' });
    expect(pair).toMatchObject({ broker: 'demo', symbol: 'USDJPY', d1State: 'bull' });
    expect(pair.signals).toHaveLength(1);
    expect(pair.signals[0]).toMatchObject({ direction: 'sell', crossAt: at.toISOString(), r: -1 });
  });

  it('values an open signal of such a pair at the close of the day', () => {
    const open = { ...stopped, stoppedAt: null };
    const pair = daySignalsOf({ broker: 'demo', symbol: 'USDJPY', replay: { entry: null, emas: null, signals: [open], joined: null, lastClose: 160.314 }, lastClose: 160.314, d1State: null });
    expect(pair.signals[0].r).toBe(1);
  });
});

describe('isActive', () => {
  const at = Date.UTC(2026, 11, 4, 9, 55);
  const signal = { direction: 'sell' as const, crossAt: new Date(at), price: 1.08, stop: 1.081, stoppedAt: null, best: 1.08, bestAt: new Date(at), targetsAt: [], worst: 0, worstAt: new Date(0), mae: 0, maeAt: new Date(0) };

  it('marks the candle right after the cross only', () => {
    expect(isActive([signal], at + 300_000)).toBe(true);
    expect(isActive([signal], at)).toBe(false);
    expect(isActive([signal], at + 600_000)).toBe(false);
  });

  it('is never active without a signal or on a past day', () => {
    expect(isActive([], at)).toBe(false);
    expect(isActive([signal], undefined)).toBe(false);
  });
});
