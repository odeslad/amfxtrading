import { describe, expect, it } from 'vitest';
import type { Candle } from '../indicators/ema';
import { improvingDays, replaySwing, type SwingSettings } from './swing-rules';

const H1_MS = 3_600_000;
const DAY_MS = 86_400_000;
const DAY = Date.UTC(2026, 0, 12);
const WICK = 0.0005;

const settings: SwingSettings = { d1Fast: 2, d1Slow: 3, h1Fast: 2, h1Slow: 4, tpStrong: 0, tpNormal: 0 };

const bar = (time: number, close: number, wick = WICK): Candle => ({ time: new Date(time), open: close, high: close + wick, low: close - wick, close });
const h1Series = (from: number, closes: number[]): Candle[] => closes.map((c, i) => bar(from + i * H1_MS, c));
const d1Series = (from: number, lows: number[], span = 0.01): Candle[] =>
  lows.map((low, i) => ({ time: new Date(from + i * DAY_MS), open: low + span / 2, high: low + span, low, close: low + span / 2 }));

// Rising days before DAY: strong bullish with these short D1 EMAs.
const bullDays = d1Series(DAY - 5 * DAY_MS, [1.0, 1.01, 1.02, 1.03, 1.04]);
const bearDays = d1Series(DAY - 5 * DAY_MS, [1.04, 1.03, 1.02, 1.01, 1.0]);

// A pullback then a rally: the fast EMA crosses the slow one upwards in the rally.
const dip = [1.1, 1.098, 1.096, 1.094, 1.092, 1.09, 1.091, 1.093, 1.095, 1.097];
const mirror = (closes: number[]): number[] => closes.map(c => Math.round((2.2 - c) * 1e5) / 1e5);

describe('replaySwing (spec 099)', () => {
  it('buys on the H1 cross up when the D1 state is bullish, with the stop under the dip', () => {
    const [trade] = replaySwing(h1Series(DAY, dip), bullDays, settings);
    expect(trade.direction).toBe('buy');
    expect(trade.d1Case).toBe('strong');
    expect(trade.stop).toBeLessThan(trade.entryPrice);
    expect(trade.stop).toBeCloseTo(1.09 - WICK, 5);
    expect(trade.exitAt).toBeNull();
  });

  it('never trades against the D1 state, nor without one', () => {
    expect(replaySwing(h1Series(DAY, dip), bearDays, settings)).toEqual([]);
    expect(replaySwing(h1Series(DAY, dip), [], settings)).toEqual([]);
  });

  it('sells the mirror case in a bearish D1', () => {
    const [trade] = replaySwing(h1Series(DAY, mirror(dip)), bearDays, settings);
    expect(trade.direction).toBe('sell');
    expect(trade.stop).toBeGreaterThan(trade.entryPrice);
  });

  it('closes at -1R on the stop, checked before the TP', () => {
    const [trade] = replaySwing(h1Series(DAY, [...dip, 1.08]), bullDays, { ...settings, tpStrong: 1 });
    expect(trade.exitReason).toBe('stop');
    expect(trade.r).toBe(-1);
  });

  it('closes at the TP of its D1 case', () => {
    const [trade] = replaySwing(h1Series(DAY, [...dip, 1.1, 1.12, 1.14]), bullDays, { ...settings, tpStrong: 2, tpNormal: 5 });
    expect(trade.exitReason).toBe('tp');
    expect(trade.r).toBe(2);
    expect(trade.exitPrice).toBeCloseTo(trade.entryPrice + 2 * (trade.entryPrice - trade.stop), 6);
  });

  it('closes on an H1 close under the slow EMA only after two higher daily lows', () => {
    const rally = Array.from({ length: 70 }, (_, i) => 1.097 + i * 0.0005);
    const drop = [1.125, 1.115];
    const h1 = h1Series(DAY, [...dip, ...rally, ...drop]);
    const flatAfter = [...bullDays, ...d1Series(DAY, [1.05, 1.05, 1.05, 1.05])];
    const risingAfter = [...bullDays, ...d1Series(DAY, [1.05, 1.06, 1.07, 1.08])];
    const [held] = replaySwing(h1, flatAfter, settings);
    expect(held.exitAt).toBeNull();
    const [closed] = replaySwing(h1, risingAfter, settings);
    expect(closed.exitReason).toBe('ema');
    expect(closed.r).toBeGreaterThan(0);
  });

  it('ignores a new cross while a trade is open', () => {
    const wave = [...dip, 1.099, 1.101, 1.097, 1.093, 1.092, 1.095, 1.099, 1.103];
    expect(replaySwing(h1Series(DAY, wave), bullDays, settings)).toHaveLength(1);
  });
});

describe('improvingDays', () => {
  it('counts closed days after the entry whose low beat the day before, not only in a row', () => {
    const d1 = d1Series(DAY, [1.1, 1.12, 1.11, 1.13]);
    expect(improvingDays(d1, 'buy', DAY, DAY + 4 * DAY_MS)).toBe(2);
    expect(improvingDays(d1, 'buy', DAY, DAY + 3 * DAY_MS)).toBe(1);
  });
});
