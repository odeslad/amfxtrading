import { describe, expect, it } from 'vitest';
import { caseOf, signalTp, tpOf } from './tpCase';

const tps = { tpWithStrong: 3, tpWithNormal: 2, tpCounterNormal: 1, tpCounterStrong: 0 };

describe('caseOf (spec 095)', () => {
  it('reads the four cases, sells mirrored', () => {
    expect(caseOf('buy', 'strong_bull')).toBe('with_strong');
    expect(caseOf('buy', 'bull')).toBe('with_normal');
    expect(caseOf('buy', 'bear')).toBe('counter_normal');
    expect(caseOf('buy', 'strong_bear')).toBe('counter_strong');
    expect(caseOf('sell', 'strong_bear')).toBe('with_strong');
    expect(caseOf('sell', 'strong_bull')).toBe('counter_strong');
  });
});

describe('tpOf and signalTp (spec 095)', () => {
  it('takes the TP of the case', () => {
    expect(tpOf(tps, 'with_strong')).toBe(3);
    expect(signalTp(tps, 'sell', 'bull')).toBe(1);
  });

  it('takes the with, normal TP for an unknown state or direction', () => {
    expect(signalTp(tps, 'buy', null)).toBe(2);
    expect(signalTp(tps, null, 'strong_bear')).toBe(2);
  });
});
