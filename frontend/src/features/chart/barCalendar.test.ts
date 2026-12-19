import { describe, expect, it } from 'vitest';
import { barSeconds, fromTradingSeconds, positionToTime, timeToPosition, tradingSeconds } from './barCalendar';

const HOUR = 3600;
const DAY = 86400;
const at = (iso: string): number => Date.parse(`${iso}:00Z`) / 1000;

// Candles every `bar` seconds from `from` to `to` (inclusive), none from Saturday 00:00 to Monday 00:00.
const week = (from: string, to: string, bar: number): { time: number }[] => {
  const out: { time: number }[] = [];
  for (let t = at(from); t <= at(to); t += bar) {
    const day = new Date(t * 1000).getUTCDay();
    if (day !== 0 && day !== 6) out.push({ time: t });
  }
  return out;
};

// Monday 7 Dec 2026 … Friday 11 Dec 2026; the next week opens Monday 14 Dec 00:00.
const BARS: [string, number][] = [['M5', 300], ['M15', 900], ['H1', HOUR], ['H4', 4 * HOUR], ['D1', DAY]];
const lastOfFriday = (bar: number): string => new Date((at('2026-12-12T00:00') - bar) * 1000).toISOString().slice(0, 16);

describe('barSeconds', () => {
  it('is the bar length when the last two candles straddle a weekend', () => {
    const candles = [...week('2026-12-11T20:00', '2026-12-11T23:00', HOUR), { time: at('2026-12-14T00:00') }];
    expect(barSeconds(candles)).toBe(HOUR);
  });

  it('ignores a holiday and missing hours between the last candles', () => {
    const candles = [...week('2026-12-22T00:00', '2026-12-24T20:00', HOUR), { time: at('2026-12-26T03:00') }, { time: at('2026-12-26T06:00') }];
    expect(barSeconds(candles)).toBe(HOUR);
  });

  it('is null with fewer than two candles', () => {
    expect(barSeconds([])).toBeNull();
    expect(barSeconds([{ time: at('2026-12-07T00:00') }])).toBeNull();
  });
});

describe('trading clock', () => {
  it('goes there and back on a trading time', () => {
    for (const iso of ['2026-12-07T00:00', '2026-12-09T13:35', '2026-12-11T23:55', '2015-01-02T09:00']) {
      expect(fromTradingSeconds(tradingSeconds(at(iso)))).toBe(at(iso));
    }
  });

  it('counts a time inside a weekend as its Monday 00:00', () => {
    const monday = tradingSeconds(at('2026-12-14T00:00'));
    expect(tradingSeconds(at('2026-12-12T00:00'))).toBe(monday);
    expect(tradingSeconds(at('2026-12-13T17:20'))).toBe(monday);
    expect(fromTradingSeconds(monday)).toBe(at('2026-12-14T00:00'));
  });

  it('puts Monday 00:00 one bar after the last bar of Friday', () => {
    expect(tradingSeconds(at('2026-12-14T00:00')) - tradingSeconds(at('2026-12-11T23:00'))).toBe(HOUR);
    expect(tradingSeconds(at('2026-12-14T00:00')) - tradingSeconds(at('2026-12-11T00:00'))).toBe(DAY);
  });
});

describe('a point ahead of the last candle', () => {
  for (const [name, bar] of BARS) {
    it(`${name}: keeps its position as candles are added through the weekend and lands on its candle`, () => {
      const all = week('2026-12-07T00:00', '2026-12-18T00:00', bar);
      const fridayLast = all.findIndex(c => c.time === at(lastOfFriday(bar)));
      const start = fridayLast - 2;
      const target = fridayLast + 3;
      const drawnOn = all.slice(0, start + 1);
      const time = positionToTime(drawnOn, barSeconds(drawnOn), target);
      expect(time).toBe(all[target].time);
      for (let count = start + 1; count <= target + 2; count++) {
        const candles = all.slice(0, count + 1);
        expect(timeToPosition(candles, barSeconds(candles), time as number)).toBeCloseTo(target, 9);
      }
    });
  }

  it('keeps a fraction of a bar across the weekend', () => {
    const candles = week('2026-12-07T00:00', '2026-12-11T23:00', HOUR);
    const last = candles.length - 1;
    const time = positionToTime(candles, HOUR, last + 1.5);
    expect(time).toBe(at('2026-12-14T00:30'));
    expect(timeToPosition(candles, HOUR, time as number)).toBeCloseTo(last + 1.5, 9);
  });

  it('keeps its position when the candles before it have a gap', () => {
    const before = week('2026-12-09T00:00', '2026-12-09T10:00', HOUR);
    const after = [...before, { time: at('2026-12-09T14:00') }];
    const time = positionToTime(after, barSeconds(after), after.length - 1 + 4) as number;
    expect(time).toBe(at('2026-12-09T18:00'));
    const next = [...after, { time: at('2026-12-09T15:00') }];
    expect(timeToPosition(next, barSeconds(next), time)).toBeCloseTo(next.length - 1 + 3, 9);
  });

  it('W1 counts every week', () => {
    const candles = [{ time: at('2026-11-22T00:00') }, { time: at('2026-11-29T00:00') }, { time: at('2026-12-06T00:00') }];
    const bar = barSeconds(candles);
    expect(positionToTime(candles, bar, 4)).toBe(at('2026-12-20T00:00'));
    expect(timeToPosition(candles, bar, at('2026-12-20T00:00'))).toBe(4);
  });
});

describe('inside the candles and before the first one', () => {
  const candles = [...week('2026-12-11T20:00', '2026-12-11T23:00', HOUR), ...week('2026-12-14T00:00', '2026-12-14T03:00', HOUR)];
  const bar = barSeconds(candles);

  it('a position on a candle is its time, and back', () => {
    candles.forEach((c, i) => {
      expect(positionToTime(candles, bar, i)).toBe(c.time);
      expect(timeToPosition(candles, bar, c.time)).toBe(i);
    });
  });

  it('between two candles it follows the distance between them, weekend included', () => {
    expect(positionToTime(candles, bar, 3.5)).toBe((candles[3].time + candles[4].time) / 2);
    expect(timeToPosition(candles, bar, (candles[3].time + candles[4].time) / 2)).toBe(3.5);
    expect(positionToTime(candles, bar, 1.25)).toBe(candles[1].time + 900);
  });

  it('before the first candle it uses the first distance', () => {
    expect(positionToTime(candles, bar, -2)).toBe(candles[0].time - 2 * HOUR);
    expect(timeToPosition(candles, bar, candles[0].time - 2 * HOUR)).toBe(-2);
  });

  it('gives nothing with fewer than two candles', () => {
    const one = [{ time: at('2026-12-07T00:00') }];
    expect(positionToTime(one, barSeconds(one), 3)).toBeNull();
    expect(timeToPosition(one, barSeconds(one), at('2026-12-08T00:00'))).toBeNull();
    expect(positionToTime([], null, 0)).toBeNull();
  });
});
