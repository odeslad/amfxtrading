import { describe, it, expect, vi } from 'vitest';

vi.mock('../db/client', () => ({ db: {} }));

import { DEFAULT_PERIODS, periodsKey, samePeriods, warmupCandles, warmupDays } from './periods';
import { STRATEGIES } from '../strategies/catalog';

describe('EMA periods (spec 097)', () => {
  it('names the periods and compares them', () => {
    expect(periodsKey(DEFAULT_PERIODS)).toBe('50/200·24/48·12/24');
    expect(samePeriods(DEFAULT_PERIODS, { ...DEFAULT_PERIODS })).toBe(true);
    expect(samePeriods(DEFAULT_PERIODS, { ...DEFAULT_PERIODS, h1Fast: 20 })).toBe(false);
  });

  it('keeps the old warm-up for the default periods and grows it with a long slow EMA', () => {
    expect(warmupCandles(DEFAULT_PERIODS)).toBe(300);
    expect(warmupDays(DEFAULT_PERIODS)).toBe(600);
    expect(warmupCandles({ ...DEFAULT_PERIODS, h1Slow: 200 })).toBe(600);
    expect(warmupDays({ ...DEFAULT_PERIODS, d1Slow: 300 })).toBe(900);
  });

  it('writes the periods in use into the legend', () => {
    const legend = STRATEGIES[0].legend({ ...DEFAULT_PERIODS, h1Fast: 20 });
    expect(legend[0]).toBe('Trend and zone: H1 EMA 20 / 48');
    expect(legend[1]).toContain('M5 EMA 12 / 24');
  });
});
