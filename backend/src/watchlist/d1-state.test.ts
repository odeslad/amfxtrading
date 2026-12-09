import { describe, expect, it } from 'vitest';
import { caseOf, d1StateOf, stateOf, tpOf } from './d1-state';
import { DEFAULT_PERIODS } from './periods';

const D1_SLOW = DEFAULT_PERIODS.d1Slow;

const DAY = 86_400_000;
const days = (closes: number[]) => closes.map((close, i) => ({ time: new Date(i * DAY), open: close, high: close, low: close, close }));

describe('stateOf (spec 095)', () => {
  it('reads the close against the fast and the slow EMA', () => {
    expect(stateOf(1.3, 1.2, 1.1)).toBe('strong_bull');
    expect(stateOf(1.15, 1.1, 1.2)).toBe('bull');
    expect(stateOf(1.15, 1.2, 1.1)).toBe('bear');
    expect(stateOf(1.0, 1.2, 1.1)).toBe('strong_bear');
  });
});

describe('d1StateOf (spec 095)', () => {
  it('uses the days before the day, the last one closed', () => {
    const rising = days(Array.from({ length: 260 }, (_, i) => 1 + i * 0.001));
    expect(d1StateOf(rising, 250 * DAY)).toBe('strong_bull');
    const falling = days(Array.from({ length: 260 }, (_, i) => 2 - i * 0.001));
    expect(d1StateOf(falling, 250 * DAY)).toBe('strong_bear');
  });

  it('is unknown with fewer closed days than the slow EMA needs', () => {
    const few = days(Array.from({ length: D1_SLOW }, () => 1));
    expect(d1StateOf(few, (D1_SLOW - 1) * DAY)).toBeNull();
  });

  it('reads the D1 EMAs of the periods it is given (spec 097)', () => {
    // Up for 200 days, then down for 5: the long EMAs stay below the close, the short ones turn above.
    const turn = days([...Array.from({ length: 200 }, (_, i) => 1 + i * 0.001), ...Array.from({ length: 5 }, (_, i) => 1.196 - i * 0.004)]);
    expect(d1StateOf(turn, 205 * DAY, { d1Fast: 50, d1Slow: 100 })).toBe('strong_bull');
    expect(d1StateOf(turn, 205 * DAY, { d1Fast: 5, d1Slow: 10 })).toBe('strong_bear');
  });
});

describe('caseOf and tpOf (spec 095)', () => {
  const tps = { tpWithStrong: 3, tpWithNormal: 2, tpCounterNormal: 1, tpCounterStrong: 0 };

  it('reads the four cases, sells mirrored', () => {
    expect(caseOf('buy', 'strong_bull')).toBe('with_strong');
    expect(caseOf('buy', 'bull')).toBe('with_normal');
    expect(caseOf('buy', 'bear')).toBe('counter_normal');
    expect(caseOf('buy', 'strong_bear')).toBe('counter_strong');
    expect(caseOf('sell', 'strong_bear')).toBe('with_strong');
    expect(caseOf('sell', 'bull')).toBe('counter_normal');
  });

  it('takes the with, normal TP when the state is unknown', () => {
    expect(caseOf('sell', null)).toBe('with_normal');
    expect(tpOf(tps, caseOf('buy', null))).toBe(2);
    expect(tpOf(tps, 'counter_strong')).toBe(0);
  });
});
