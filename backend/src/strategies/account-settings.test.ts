import { describe, expect, it } from 'vitest';
import { ACCOUNT_DEFAULTS, composeAccountSettings, pairsOf } from './account-settings';

const strategy = { pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10, tpWithStrong: 3, tpWithNormal: 2, tpCounterNormal: 1, tpCounterStrong: 0 };
const execution = { on: true, riskPct: 0.5, spreadSaving: true };
const variant = { fromHour: 23, pairs: ['AUDCAD', 'EURGBP'] };

describe('composeAccountSettings (spec 092 + 094)', () => {
  it('reads execution, the variant pairs and the strategy settings as one value', () => {
    expect(composeAccountSettings(execution, variant, strategy)).toEqual({
      on: true, riskPct: 0.5, spreadSaving: true, fromHour: 23, pairs: ['AUDCAD', 'EURGBP'],
      pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10, tpWithStrong: 3, tpWithNormal: 2, tpCounterNormal: 1, tpCounterStrong: 0,
    });
  });

  it('keeps an account without a variant off, with the strategy settings', () => {
    expect(composeAccountSettings(execution, null, strategy)).toEqual({ ...ACCOUNT_DEFAULTS, ...strategy });
    expect(composeAccountSettings(null, null, strategy).on).toBe(false);
  });

  it('reads malformed pairs as none', () => {
    expect(pairsOf(null)).toEqual([]);
    expect(pairsOf({ demo: ['AUDCAD'] })).toEqual([]);
    expect(pairsOf(['AUDCAD', 1])).toEqual(['AUDCAD']);
  });
});
