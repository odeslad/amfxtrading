import { describe, it, expect } from 'vitest';
import type { Candle } from '../indicators/ema';
import { isAgainst, liveEma, replayDay, touchesZone, trendOf } from './watchlist-rules';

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
