import { describe, expect, it } from 'vitest';
import type { Candle } from '../chart/candles';
import { candlesAtInstant, displayDate, instantForDate, nextInstant, previousInstant, randomDate, steppable } from './replayCandles';

const SHIFT = 3600;
// Candle times are the chart's clock plus one hour.
const at = (iso: string): number => Date.parse(`${iso}:00Z`) / 1000 + SHIFT;

const candle = (time: number, open: number, high: number, low: number, close: number): Candle => ({ time, open, high, low, close });

// Wednesday 14 Oct 2026, 08:00 to 10:00 in the chart's clock.
const m5 = Array.from({ length: 24 }, (_, i) => {
  const base = 1.1 + i * 0.001;
  return candle(at('2026-10-14T08:00') + i * 300, base, base + 0.0005, base - 0.0005, base + 0.001);
});
const h1 = [
  candle(at('2026-10-14T07:00'), 1.09, 1.101, 1.089, 1.1),
  candle(at('2026-10-14T08:00'), 1.1, 1.1125, 1.0995, 1.112),
  candle(at('2026-10-14T09:00'), 1.112, 1.1245, 1.1115, 1.124),
];

describe('nextInstant and previousInstant', () => {
  it('move to the close of the next and of the previous step candle', () => {
    const instant = at('2026-10-14T09:00');
    expect(nextInstant(m5, 'M5', instant)).toBe(at('2026-10-14T09:05'));
    expect(previousInstant(m5, 'M5', instant)).toBe(at('2026-10-14T08:55'));
  });

  it('give null past the last candle and before the first one', () => {
    expect(nextInstant(m5, 'M5', at('2026-10-14T10:00'))).toBeNull();
    expect(previousInstant(m5, 'M5', at('2026-10-14T08:05'))).toBeNull();
  });

  it('skip a weekend gap', () => {
    const friday = candle(at('2026-10-16T22:00'), 1, 1, 1, 1);
    const monday = candle(at('2026-10-19T00:00'), 1, 1, 1, 1);
    const fridayClose = at('2026-10-16T23:00');
    expect(nextInstant([friday, monday], 'H1', fridayClose)).toBe(at('2026-10-19T01:00'));
    expect(previousInstant([friday, monday], 'H1', at('2026-10-19T01:00'))).toBe(fridayClose);
  });

  it('land on the next step boundary from an instant inside a step candle', () => {
    expect(nextInstant(h1, 'H1', at('2026-10-14T09:05'))).toBe(at('2026-10-14T10:00'));
    expect(previousInstant(h1, 'H1', at('2026-10-14T09:05'))).toBe(at('2026-10-14T09:00'));
  });
});

describe('steppable', () => {
  it('drops the weekend bars the chart hides, except on W1', () => {
    const saturday = candle(Date.parse('2026-10-17T10:00:00Z') / 1000, 1, 1, 1, 1);
    const monday = candle(Date.parse('2026-10-19T10:00:00Z') / 1000, 1, 1, 1, 1);
    expect(steppable([saturday, monday], 'H1')).toEqual([monday]);
    expect(steppable([saturday, monday], 'W1')).toEqual([saturday, monday]);
  });
});

describe('candlesAtInstant', () => {
  it('shows only the candles closed by the instant on the step timeframe', () => {
    const shown = candlesAtInstant(m5, 'M5', m5, 'M5', at('2026-10-14T09:00'));
    expect(shown).toEqual(m5.slice(0, 12));
  });

  it('rebuilds the candle in progress of a higher timeframe from the step candles', () => {
    const shown = candlesAtInstant(h1, 'H1', m5, 'M5', at('2026-10-14T09:15'));
    expect(shown.slice(0, 2)).toEqual(h1.slice(0, 2));
    expect(shown[2]).toEqual({
      time: at('2026-10-14T09:00'),
      open: m5[12].open,
      high: m5[14].high,
      low: m5[12].low,
      close: m5[14].close,
    });
  });

  it('has no candle in progress when the instant is on a boundary of the chart timeframe', () => {
    expect(candlesAtInstant(h1, 'H1', m5, 'M5', at('2026-10-14T09:00'))).toEqual(h1.slice(0, 2));
  });

  it('shows several candles per step on a timeframe lower than the step', () => {
    const before = candlesAtInstant(m5, 'M5', h1, 'H1', at('2026-10-14T09:00'));
    const after = candlesAtInstant(m5, 'M5', h1, 'H1', at('2026-10-14T10:00'));
    expect(after.length - before.length).toBe(12);
  });

  it('takes the start of a weekly candle in progress from the stored W1 candles', () => {
    // MT4 opens the weekly bar on Sunday: 11 Oct 2026.
    const weekOpen = Date.parse('2026-10-11T00:00:00Z') / 1000;
    const w1 = [candle(weekOpen - 604800, 1, 1.2, 0.9, 1.05), candle(weekOpen, 1.05, 1.5, 1, 1.4)];
    const d1 = [1, 2, 3].map(day => candle(weekOpen + day * 86400, 1.05 + day * 0.01, 1.1 + day * 0.01, 1.04, 1.06 + day * 0.01));
    const shown = candlesAtInstant(w1, 'W1', d1, 'D1', weekOpen + 3 * 86400);
    expect(shown).toEqual([w1[0], { time: weekOpen, open: d1[0].open, high: d1[1].high, low: 1.04, close: d1[1].close }]);
  });

  it('leaves out a candle in progress that no step candle covers yet', () => {
    expect(candlesAtInstant(h1, 'H1', [], 'M5', at('2026-10-14T09:15'))).toEqual(h1.slice(0, 2));
  });
});

describe('instantForDate', () => {
  it('places the instant on the start time when a candle closes there', () => {
    expect(instantForDate('2026-10-14', '09:00', m5, 'M5')).toBe(at('2026-10-14T09:00'));
  });

  it('moves to the close of the first candle that ends after the start time', () => {
    expect(instantForDate('2026-10-14', '09:02', m5, 'M5')).toBe(at('2026-10-14T09:05'));
    expect(instantForDate('2026-10-14', '08:30', h1, 'H1')).toBe(at('2026-10-14T09:00'));
  });

  it('gives null for a day without candles', () => {
    const friday = candle(at('2026-10-16T23:55'), 1, 1, 1, 1);
    const monday = candle(at('2026-10-19T00:00'), 1, 1, 1, 1);
    expect(instantForDate('2026-10-17', '00:00', [friday, monday], 'M5')).toBeNull();
    expect(instantForDate('2026-10-17', '09:00', [friday, monday], 'M5')).toBeNull();
    expect(instantForDate('2026-10-21', '09:00', [friday, monday], 'M5')).toBeNull();
  });

  it('gives null for a date or a time that is not valid', () => {
    expect(instantForDate('', '09:00', m5, 'M5')).toBeNull();
  });
});

describe('randomDate', () => {
  const first = at('2026-10-12T00:00');
  const last = at('2026-10-18T23:00');

  it('gives a weekday inside the range in the chart\'s clock', () => {
    expect(randomDate(first, last, () => 0)).toBe('2026-10-12');
    expect(randomDate(first, last, () => 0.5)).toBe('2026-10-15');
  });

  it('draws again when it lands on a weekend', () => {
    const draws = [0.99, 0.9, 0.3];
    expect(randomDate(first, last, () => draws.shift() ?? 0)).toBe('2026-10-14');
  });

  it('gives null for an empty range or one with only a weekend', () => {
    expect(randomDate(last, first)).toBeNull();
    expect(randomDate(at('2026-10-17T00:00'), at('2026-10-18T23:00'))).toBeNull();
  });
});

describe('displayDate', () => {
  it('is one hour behind the candle time', () => {
    expect(displayDate(Date.parse('2026-10-15T00:30:00Z') / 1000)).toBe('2026-10-14');
  });
});
