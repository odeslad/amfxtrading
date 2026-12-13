import { describe, expect, it } from 'vitest';
import { ACCOUNT_DEFAULTS, composeAccountSettings, pairsOf } from './account-settings';
import { DEFAULT_PERIODS } from '../watchlist/periods';

const strategy = { pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10, tpWithStrong: 3, tpWithNormal: 2, tpCounterNormal: 1, tpCounterStrong: 0, ...DEFAULT_PERIODS };
const { d1Fast: _d1f, d1Slow: _d1s, h1Fast: _h1f, h1Slow: _h1s, m5Fast: _m5f, m5Slow: _m5s, ...trading } = strategy;
const execution = { on: true, riskPct: 0.5, spreadSaving: true };
const variant = { fromHour: 23, pairs: ['AUDCAD', 'EURGBP'] };
const full = { ...strategy, stopPlacement: 'candle' as const, emaGapMin: null, emaGapMax: null };

describe('composeAccountSettings (spec 092 + 094)', () => {
  it('reads execution, the variant pairs and the strategy settings as one value', () => {
    expect(composeAccountSettings(execution, variant, full)).toEqual({
      on: true, riskPct: 0.5, spreadSaving: true, fromHour: 23, pairs: ['AUDCAD', 'EURGBP'],
      pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10, tpWithStrong: 3, tpWithNormal: 2, tpCounterNormal: 1, tpCounterStrong: 0,
    });
  });

  it('keeps an account without a variant off, with the strategy settings', () => {
    expect(composeAccountSettings(execution, null, full)).toEqual({ ...ACCOUNT_DEFAULTS, ...trading });
    expect(composeAccountSettings(null, null, full).on).toBe(false);
  });

  it('reads malformed pairs as none', () => {
    expect(pairsOf(null)).toEqual([]);
    expect(pairsOf({ demo: ['AUDCAD'] })).toEqual([]);
    expect(pairsOf(['AUDCAD', 1])).toEqual(['AUDCAD']);
  });
});
