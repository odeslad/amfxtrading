import { describe, expect, it } from 'vitest';
import type { Candle } from '../indicators/ema';
import { emaGap, improvingDays, replaySwing, swingStop, type SwingSettings } from './swing-rules';
import { calculateEma } from '../indicators/ema';

const H1_MS = 3_600_000;
const DAY_MS = 86_400_000;
const DAY = Date.UTC(2026, 0, 12);
const WICK = 0.0005;

const settings: SwingSettings = { d1Fast: 2, d1Slow: 3, h1Fast: 2, h1Slow: 4, tpStrong: 0, tpNormal: 0, stop: 'candle', gapMin: null, gapMax: null };
const PIP = 0.0001;
const replay = (h1: Candle[], d1: Candle[], s: SwingSettings, pip = PIP) => replaySwing(h1, d1, s, pip);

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

describe('the stop placement (spec 106)', () => {
  const candles = h1Series(DAY, dip);
  const fast = calculateEma(candles, settings.h1Fast);

  it('puts the EMA stop on the fast EMA at its valley, closer than the candle stop', () => {
    const [onCandle] = replay(candles, bullDays, settings);
    const [onEma] = replay(candles, bullDays, { ...settings, stop: 'ema' });
    const valley = Math.min(...fast.filter((v): v is number => v !== null));
    expect(onEma.stop).toBeCloseTo(valley, 8);
    expect(onEma.stop).toBeGreaterThan(onCandle.stop);
    expect(onEma.stop).toBeLessThan(onEma.entryPrice);
    expect(onEma.entryAt).toEqual(onCandle.entryAt);
  });

  it('mirrors it on the peak for a sell', () => {
    const [onCandle] = replay(h1Series(DAY, mirror(dip)), bearDays, settings);
    const [onEma] = replay(h1Series(DAY, mirror(dip)), bearDays, { ...settings, stop: 'ema' });
    expect(onEma.stop).toBeLessThan(onCandle.stop);
    expect(onEma.stop).toBeGreaterThan(onEma.entryPrice);
  });

  it('with no turn in the stretch takes the EMA at its lowest', () => {
    const falling = h1Series(DAY, [1.1, 1.09, 1.08, 1.07, 1.06]);
    const ema = calculateEma(falling, 2);
    expect(swingStop(falling, ema, 1, 4, 'buy', 'ema')).toBe(ema[4]);
  });

  it('skips a signal whose EMA stop is not beyond the entry', () => {
    // A cross up on a candle that closes under the EMA valley cannot happen with rising closes;
    // forcing the valley above the close: the last candle falls back under it.
    const closes = [1.1, 1.098, 1.096, 1.094, 1.092, 1.09, 1.0995, 1.0905];
    const onEma = replay(h1Series(DAY, closes), bullDays, { ...settings, stop: 'ema' });
    for (const trade of onEma) expect(trade.stop).toBeLessThan(trade.entryPrice);
  });
});

describe('the MAE (spec 106)', () => {
  const rOf = (t: { entryPrice: number; stop: number }, price: number): number => Math.round(((price - t.entryPrice) / (t.entryPrice - t.stop)) * 100) / 100;

  it('is zero while the price has not gone against the entry before its best', () => {
    const [trade] = replay(h1Series(DAY, dip), bullDays, settings);
    expect(trade.maeR).toBe(0);
  });

  it('takes the worst price before the MFE and ignores a deeper one after it', () => {
    const [trade] = replay(h1Series(DAY, [...dip, 1.0925, 1.105, 1.092]), bullDays, settings);
    expect(trade.exitAt).toBeNull();
    expect(trade.mfeR).toBe(rOf(trade, 1.105 + WICK));
    expect(trade.maeR).toBe(rOf(trade, 1.0925 - WICK));
    expect(trade.maeR).toBeLessThan(0);
  });

  it('mirrors it on a sell', () => {
    const [trade] = replay(h1Series(DAY, mirror([...dip, 1.0925, 1.105, 1.092])), bearDays, settings);
    expect(trade.maeR).toBeLessThan(0);
    expect(trade.maeR).toBeGreaterThan(-1);
  });
});

describe('the EMA gap filter (spec 107)', () => {
  // Two crosses up: the first after a gap of 20 pips, the second (candle 16) after one of about 14.
  const wave = [...dip, 1.099, 1.101, 1.097, 1.093, 1.092, 1.095, 1.099, 1.103];
  const candles = h1Series(DAY, wave);
  const hour = (i: number): Date => new Date(DAY + i * H1_MS);

  it('measures the largest distance on the side against the trade, up to the candle before the cross', () => {
    const fast = calculateEma(candles, settings.h1Fast);
    const slow = calculateEma(candles, settings.h1Slow);
    expect(emaGap(fast, slow, 0, 8, 'buy') / PIP).toBeCloseTo(20, 6);
    expect(emaGap(fast, slow, 0, 8, 'sell')).toBe(0);
    const sells = h1Series(DAY, mirror(wave));
    expect(emaGap(calculateEma(sells, settings.h1Fast), calculateEma(sells, settings.h1Slow), 0, 8, 'sell') / PIP).toBeCloseTo(20, 6);
  });

  it('leaves the trades as they were with no limits', () => {
    const [trade, ...rest] = replay(candles, bullDays, settings);
    expect(trade.entryAt).toEqual(hour(8));
    expect(rest).toEqual([]);
  });

  it('skips a signal over Max and still takes the next cross', () => {
    const trades = replay(candles, bullDays, { ...settings, gapMax: 18 });
    expect(trades.map(t => t.entryAt)).toEqual([hour(16)]);
  });

  it('skips a signal under Min', () => {
    expect(replay(candles, bullDays, { ...settings, gapMin: 21 })).toEqual([]);
    expect(replay(candles, bullDays, { ...settings, gapMin: 15 }).map(t => t.entryAt)).toEqual([hour(8)]);
    expect(replay(candles, bullDays, { ...settings, gapMin: 20, gapMax: 20.5 }).map(t => t.entryAt)).toEqual([hour(8)]);
  });

  it('reads the gap in the pair\'s pips', () => {
    expect(replay(candles, bullDays, { ...settings, gapMin: 1 }, 0.01)).toEqual([]);
  });
});

describe('replaySwing (spec 099)', () => {
  it('buys on the H1 cross up when the D1 state is bullish, with the stop under the dip', () => {
    const [trade] = replay(h1Series(DAY, dip), bullDays, settings);
    expect(trade.direction).toBe('buy');
    expect(trade.d1Case).toBe('strong');
    expect(trade.stop).toBeLessThan(trade.entryPrice);
    expect(trade.stop).toBeCloseTo(1.09 - WICK, 5);
    expect(trade.exitAt).toBeNull();
  });

  it('never trades against the D1 state, nor without one', () => {
    expect(replay(h1Series(DAY, dip), bearDays, settings)).toEqual([]);
    expect(replay(h1Series(DAY, dip), [], settings)).toEqual([]);
  });

  it('sells the mirror case in a bearish D1', () => {
    const [trade] = replay(h1Series(DAY, mirror(dip)), bearDays, settings);
    expect(trade.direction).toBe('sell');
    expect(trade.stop).toBeGreaterThan(trade.entryPrice);
  });

  it('closes at -1R on the stop, checked before the TP', () => {
    const [trade] = replay(h1Series(DAY, [...dip, 1.08]), bullDays, { ...settings, tpStrong: 1 });
    expect(trade.exitReason).toBe('stop');
    expect(trade.r).toBe(-1);
  });

  it('closes at the TP of its D1 case', () => {
    const [trade] = replay(h1Series(DAY, [...dip, 1.1, 1.12, 1.14]), bullDays, { ...settings, tpStrong: 2, tpNormal: 5 });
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
    const [held] = replay(h1, flatAfter, settings);
    expect(held.exitAt).toBeNull();
    const [closed] = replay(h1, risingAfter, settings);
    expect(closed.exitReason).toBe('ema');
    expect(closed.r).toBeGreaterThan(0);
  });

  it('ignores a new cross while a trade is open', () => {
    const wave = [...dip, 1.099, 1.101, 1.097, 1.093, 1.092, 1.095, 1.099, 1.103];
    expect(replay(h1Series(DAY, wave), bullDays, settings)).toHaveLength(1);
  });
});

describe('improvingDays', () => {
  it('counts closed days after the entry whose low beat the day before, not only in a row', () => {
    const d1 = d1Series(DAY, [1.1, 1.12, 1.11, 1.13]);
    expect(improvingDays(d1, 'buy', DAY, DAY + 4 * DAY_MS)).toBe(2);
    expect(improvingDays(d1, 'buy', DAY, DAY + 3 * DAY_MS)).toBe(1);
  });
});
