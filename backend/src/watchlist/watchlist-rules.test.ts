import { describe, it, expect } from 'vitest';
import type { Candle } from '../indicators/ema';
import { advanceSignal, reachedTargets, trackAdverse, isAgainst, liveEma, replayDay, rMultiple, signalR, signalStop, touchesZone, trendOf } from './watchlist-rules';
import { DEFAULT_PERIODS } from './periods';

const M5_MS = 300_000;
const H1_MS = 3_600_000;
const DAY = Date.UTC(2026, 11, 3, 0, 0);

const flat = (time: number, close: number): Candle => ({ time: new Date(time), open: close, high: close, low: close, close });
const bar = (time: number, low: number, high: number, close: number): Candle => ({ time: new Date(time), open: close, high, low, close });

// H1 candles ending before `until`, rising (bullish EMAs) or falling (bearish).
function h1Series(until: number, count: number, start: number, step: number): Candle[] {
  return Array.from({ length: count }, (_, i) => flat(until - (count - i) * H1_MS, start + i * step));
}

// M5 candles from `from`, closes given; each candle's low/high spans `wick` around the close.
function m5Series(from: number, closes: number[], wick = 0): Candle[] {
  return closes.map((c, i) => bar(from + i * M5_MS, c - wick, c + wick, c));
}

const repeat = (value: number, n: number): number[] => Array.from({ length: n }, () => value);

describe('helpers', () => {
  it('steps a live EMA toward the price', () => {
    expect(liveEma(1, 3, 2)).toBeCloseTo(1.5);
  });

  it('reads the trend, the M5 side and the zone', () => {
    expect(trendOf(2, 1)).toBe('buy');
    expect(trendOf(1, 2)).toBe('sell');
    expect(trendOf(1, 1)).toBeNull();
    expect(isAgainst('buy', 1, 2)).toBe(true);
    expect(isAgainst('sell', 1, 2)).toBe(false);
    expect(touchesZone(0.9, 1.05, 1.0, 1.1)).toBe(true);
    expect(touchesZone(1.2, 1.3, 1.0, 1.1)).toBe(false);
  });
});

describe('replayDay', () => {
  // A bullish H1 trend whose EMA 24 / 48 sit a little below 1.2.
  const h1Up = h1Series(DAY, 300, 1.1, 0.0003);
  const zoneTop = 1.1 + 299 * 0.0003 - 0.004;

  it('joins a bullish pair when an M5 pullback reaches the zone, then counts each cross back up', () => {
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.2, 300));
    const pullback = repeat(zoneTop - 0.001, 30);
    const rally = repeat(1.2, 30);
    const day = m5Series(DAY, [...pullback, ...rally, ...pullback, ...rally]);
    const { entry, emas } = replayDay([...warm, ...day], h1Up, DAY);
    expect(entry?.direction).toBe('buy');
    expect(entry?.signals).toBe(2);
    expect(entry?.enteredAt.getTime()).toBeGreaterThanOrEqual(DAY);
    expect(emas).not.toBeNull();
  });

  it('needs a new touch of the zone before the next signal counts', () => {
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.2, 300));
    const dipAboveZone = repeat(zoneTop + 0.004, 30);
    const day = m5Series(DAY, [...repeat(zoneTop - 0.001, 30), ...repeat(1.2, 30), ...dipAboveZone, ...repeat(1.2, 30)]);
    expect(replayDay([...warm, ...day], h1Up, DAY).entry?.signals).toBe(1);
  });

  it('does not re-arm on a touch while M5 runs with the trend (spec 096)', () => {
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.2, 300));
    const spike = [bar(DAY + 90 * M5_MS, zoneTop - 0.001, 1.2, 1.2)];
    const later = m5Series(DAY + 91 * M5_MS, [...repeat(zoneTop + 0.004, 30), ...repeat(1.2, 30)]);
    const candles = [...warm, ...m5Series(DAY, [...repeat(zoneTop - 0.001, 30), ...repeat(1.2, 60)]), ...spike, ...later];
    expect(replayDay(candles, h1Up, DAY).entry?.signals).toBe(1);
  });

  it('re-arms on a touch while M5 runs against the trend', () => {
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.2, 300));
    const day = m5Series(DAY, [...repeat(zoneTop - 0.001, 30), ...repeat(1.2, 30), ...repeat(zoneTop + 0.004, 29), zoneTop - 0.001, ...repeat(1.2, 30)]);
    expect(replayDay([...warm, ...day], h1Up, DAY).entry?.signals).toBe(2);
  });

  it('replays with the EMA periods it is given (spec 097)', () => {
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.2, 300));
    const day = m5Series(DAY, [...repeat(zoneTop - 0.001, 30), ...repeat(1.2, 30)]);
    const byDefault = replayDay([...warm, ...day], h1Up, DAY);
    expect(replayDay([...warm, ...day], h1Up, DAY, Infinity, DEFAULT_PERIODS)).toEqual(byDefault);
    const other = replayDay([...warm, ...day], h1Up, DAY, Infinity, { ...DEFAULT_PERIODS, m5Fast: 5, m5Slow: 50, h1Fast: 10, h1Slow: 20 });
    expect(other.emas!.m5Slow).not.toBeCloseTo(byDefault.emas!.m5Slow, 4);
    expect(other.emas!.h1Fast).not.toBeCloseTo(byDefault.emas!.h1Fast, 4);
  });

  it('keeps the pair when the price falls past the EMA 48', () => {
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.2, 300));
    const day = m5Series(DAY, [...repeat(zoneTop - 0.001, 3), ...repeat(1.0, 40)]);
    const { entry } = replayDay([...warm, ...day], h1Up, DAY);
    expect(entry?.direction).toBe('buy');
    expect(entry?.signals).toBe(0);
  });

  it('ignores a touch while M5 is still with the trend', () => {
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.0, 300));
    const day = m5Series(DAY, repeat(1.3, 20), 0.2);
    expect(replayDay([...warm, ...day], h1Up, DAY).entry).toBeNull();
  });

  it('joins a bearish pair on a rally into the zone', () => {
    const h1Down = h1Series(DAY, 300, 1.3, -0.0003);
    const zoneBottom = 1.3 - 299 * 0.0003 + 0.004;
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.1, 300));
    const day = m5Series(DAY, [...repeat(zoneBottom + 0.001, 30), ...repeat(1.1, 30)]);
    const { entry } = replayDay([...warm, ...day], h1Down, DAY);
    expect(entry?.direction).toBe('sell');
    expect(entry?.signals).toBe(1);
  });

  it('drops the pair when the H1 EMAs cross', () => {
    const h1Flip = [...h1Series(DAY, 300, 1.1, 0.0003), ...Array.from({ length: 24 }, (_, i) => flat(DAY + i * H1_MS, 1.0 - i * 0.002))];
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.2, 300));
    const day = m5Series(DAY, [...repeat(zoneTop - 0.001, 30), ...repeat(1.0, 270)]);
    expect(replayDay([...warm, ...day], h1Flip, DAY).entry?.direction).not.toBe('buy');
  });

  it('keeps following a signal after the pair has left the list (spec 102)', () => {
    const top = 1.1 + 299 * 0.0003;
    const h1Turn = [...h1Series(DAY, 300, 1.1, 0.0003), ...Array.from({ length: 24 }, (_, i) => flat(DAY + i * H1_MS, i < 3 ? top : 1.0))];
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.2, 300));
    const calm = m5Series(DAY, [...repeat(zoneTop - 0.001, 30), ...repeat(1.2, 42)]);
    const stopAt = DAY + 72 * M5_MS;
    const fall = [bar(stopAt, 1.1, 1.2, 1.15), ...m5Series(stopAt + M5_MS, repeat(1.15, 20))];
    const { entry, signals } = replayDay([...warm, ...calm, ...fall], h1Turn, DAY);
    expect(entry?.direction).not.toBe('buy');
    expect(signals[0].direction).toBe('buy');
    expect(signals[0].crossAt.getTime()).toBeLessThan(DAY + 4 * H1_MS);
    expect(signals[0].stoppedAt?.getTime()).toBe(stopAt);
    expect(signals[0].best).toBeCloseTo(1.2);
  });

  it('starts a new day empty: candles before the day do not count', () => {
    const warm = m5Series(DAY - 300 * M5_MS, [...repeat(1.2, 240), ...repeat(zoneTop - 0.001, 30), ...repeat(1.2, 30)]);
    const day = m5Series(DAY, repeat(1.2, 20));
    expect(replayDay([...warm, ...day], h1Up, DAY).entry).toBeNull();
  });

  it('gives nothing with too few candles', () => {
    const day = m5Series(DAY, repeat(1.1, 10));
    const result = replayDay(day, h1Up.slice(-10), DAY);
    expect(result.entry).toBeNull();
    expect(result.emas).toBeNull();
  });
});

describe('signal levels', () => {
  const candles = [1.10, 1.08, 1.05, 1.06, 1.09, 1.12].map((c, i) => bar(DAY + i * M5_MS, c - 0.005, c + 0.005, c));

  it('puts a buy stop at the lowest low next to the EMA 12 valley', () => {
    const fast = [1.10, 1.09, 1.07, 1.065, 1.07, 1.09];
    expect(signalStop(candles, fast, 0, 5, 'buy')).toBeCloseTo(1.045);
  });

  it('ignores a lower low farther than two candles from the valley', () => {
    const lows = [1.0, 1.08, 1.08, 1.07, 1.075, 1.08, 1.09].map((l, i) => bar(DAY + i * M5_MS, l, l + 0.01, l + 0.005));
    const fast = [1.1, 1.09, 1.085, 1.084, 1.083, 1.082, 1.09];
    expect(signalStop(lows, fast, 0, 6, 'buy')).toBeCloseTo(1.07);
  });

  it('takes the last valley before the signal, not the deepest one', () => {
    const lows = [1.10, 1.02, 1.08, 1.09, 1.06, 1.08, 1.10, 1.11, 1.12].map((l, i) => bar(DAY + i * M5_MS, l, l + 0.01, l + 0.005));
    const fast = [1.10, 1.05, 1.06, 1.08, 1.07, 1.075, 1.08, 1.09, 1.10];
    expect(signalStop(lows, fast, 0, 8, 'buy')).toBeCloseTo(1.06);
  });

  it('puts a sell stop at the highest high next to the EMA 12 peak', () => {
    const fast = [1.10, 1.11, 1.12, 1.115, 1.11, 1.10];
    expect(signalStop(candles, fast, 0, 5, 'sell')).toBeCloseTo(1.105);
  });

  it('measures the price in R from the signal', () => {
    expect(rMultiple('buy', { price: 160.848, stop: 160.730, stopped: false, best: 0 }, 161.074)).toBeCloseTo(1.92, 2);
    expect(rMultiple('sell', { price: 1.2, stop: 1.21, stopped: false, best: 0 }, 1.18)).toBeCloseTo(2);
    expect(rMultiple('buy', { price: 1.2, stop: 1.2, stopped: false, best: 0 }, 1.3)).toBeNull();
  });

  it('caps the R at -1 at the stop and clears it once M5 turns against', () => {
    const levels = { price: 1.2, stop: 1.19, stopped: false, best: 0 };
    expect(signalR('buy', levels, 1.215, false)).toBeCloseTo(1.5);
    expect(signalR('buy', levels, 1.185, false)).toBe(-1);
    expect(signalR('buy', levels, 1.185, true)).toBeNull();
    expect(signalR('buy', { ...levels, stopped: true }, 1.25, false)).toBe(-1);
    expect(signalR('sell', { price: 1.2, stop: 1.21, stopped: false, best: 0 }, 1.215, true)).toBeNull();
  });

  it('moves the MFE until the stop and then freezes it', () => {
    let levels = { price: 1.2, stop: 1.19, stopped: false, best: 1.2 };
    levels = advanceSignal('buy', levels, 1.195, 1.23);
    expect(levels.best).toBeCloseTo(1.23);
    levels = advanceSignal('buy', levels, 1.185, 1.21);
    expect(levels.stopped).toBe(true);
    expect(levels.best).toBeCloseTo(1.23);
    expect(rMultiple('buy', levels, levels.best)).toBeCloseTo(3);
  });

  it('records the last signal while replaying the day', () => {
    const h1 = h1Series(DAY, 300, 1.1, 0.0003);
    const zoneTop = 1.1 + 299 * 0.0003 - 0.004;
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.2, 300));
    const day = m5Series(DAY, [...repeat(zoneTop - 0.001, 30), ...repeat(1.2, 30)]);
    const signal = replayDay([...warm, ...day], h1, DAY).entry?.lastSignal;
    expect(signal?.price).toBeCloseTo(1.2);
    expect(signal?.stop).toBeCloseTo(zoneTop - 0.001);
    expect(signal?.stopped).toBe(false);
  });

  it('keeps every signal of the day with its stop and MFE times', () => {
    const h1 = h1Series(DAY, 300, 1.1, 0.0003);
    const zoneTop = 1.1 + 299 * 0.0003 - 0.004;
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.2, 300));
    const pullback = repeat(zoneTop - 0.001, 30);
    const day = m5Series(DAY, [...pullback, ...repeat(1.2, 30), ...pullback, ...repeat(1.2, 30), ...repeat(1.21, 5)]);
    const { signals, lastClose } = replayDay([...warm, ...day], h1, DAY);
    expect(signals).toHaveLength(2);
    const [first, second] = signals;
    expect(first.stoppedAt?.getTime()).toBe(DAY + 60 * M5_MS);
    expect(first.bestAt.getTime()).toBe(first.crossAt.getTime());
    expect(second.crossAt.getTime()).toBeGreaterThan(first.stoppedAt!.getTime());
    expect(second.stoppedAt).toBeNull();
    expect(second.best).toBeCloseTo(1.21);
    expect(second.bestAt.getTime()).toBe(DAY + 120 * M5_MS);
    expect(first.targetsAt).toEqual([]);
    expect(lastClose).toBeCloseTo(1.21);
  });

  it('stops the replay at the end of the day', () => {
    const h1 = h1Series(DAY, 300, 1.1, 0.0003);
    const zoneTop = 1.1 + 299 * 0.0003 - 0.004;
    const warm = m5Series(DAY - 300 * M5_MS, repeat(1.2, 300));
    const pullback = repeat(zoneTop - 0.001, 30);
    const day = m5Series(DAY, [...pullback, ...repeat(1.2, 30), ...pullback, ...repeat(1.2, 30)]);
    expect(replayDay([...warm, ...day], h1, DAY, DAY + 60 * M5_MS).signals).toHaveLength(1);
  });

  it('records when the MFE first reaches each target R', () => {
    const at = new Date(DAY);
    const later = new Date(DAY + M5_MS);
    const levels = { price: 1.2, stop: 1.19, stopped: false, best: 1.221 };
    const first = reachedTargets('buy', levels, [], at);
    expect(first.map(t => t.r)).toEqual([1, 1.5, 2]);
    const second = reachedTargets('buy', { ...levels, best: 1.231 }, first, later);
    expect(second.map(t => [t.r, t.at.getTime()])).toEqual([[1, DAY], [1.5, DAY], [2, DAY], [3, DAY + M5_MS]]);
  });

  it('keeps the MAE seen before each new MFE', () => {
    const t = (i: number): Date => new Date(DAY + i * M5_MS);
    let rec = { worst: 1.2, worstAt: t(0), mae: 1.2, maeAt: t(0) };
    rec = trackAdverse('buy', rec, { low: 1.195, high: 1.201, time: t(1) }, false);
    rec = trackAdverse('buy', rec, { low: 1.198, high: 1.21, time: t(2) }, true);
    expect(rec.mae).toBeCloseTo(1.195);
    expect(rec.maeAt).toEqual(t(1));
    rec = trackAdverse('buy', rec, { low: 1.19, high: 1.2, time: t(3) }, false);
    expect(rec.mae).toBeCloseTo(1.195);
    expect(rec.worst).toBeCloseTo(1.19);
  });
});
