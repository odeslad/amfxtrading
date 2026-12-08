import { describe, expect, it } from 'vitest';
import { ACCOUNT_DEFAULTS, composeAccountSettings, pairsOffOf, splitAccountSettings, type AccountSettingsValue } from './account-settings';

const strategy = { pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10 };
const execution = { on: true, riskPct: 0.5, spreadSaving: true };
const variant = { fromHour: 23, target: 1.5, pairsOff: { demo: ['AUDCAD'], darwinex: ['EURGBP'] } };

describe('composeAccountSettings (spec 092)', () => {
  it('reads execution, the variant pairs of its broker and the strategy settings as one value', () => {
    expect(composeAccountSettings('demo', execution, variant, strategy)).toEqual({
      on: true, riskPct: 0.5, spreadSaving: true, fromHour: 23, target: 1.5, pairsOff: ['AUDCAD'],
      pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10,
    });
  });

  it('keeps an account without a variant off, with the strategy settings', () => {
    expect(composeAccountSettings('demo', execution, null, strategy)).toEqual({ ...ACCOUNT_DEFAULTS, ...strategy });
    expect(composeAccountSettings('demo', null, null, strategy).on).toBe(false);
  });

  it('reads malformed pairs as none', () => {
    expect(pairsOffOf(null, 'demo')).toEqual([]);
    expect(pairsOffOf({ demo: 'x' }, 'demo')).toEqual([]);
    expect(pairsOffOf({ demo: ['A', 1] }, 'demo')).toEqual(['A']);
  });
});

describe('splitAccountSettings (spec 092)', () => {
  it('puts each field at its level and keeps the other brokers\' pairs of the variant', () => {
    const value: AccountSettingsValue = { ...ACCOUNT_DEFAULTS, on: true, fromHour: 9, target: 2, pairsOff: ['GBPJPY'], pauseTo: 60 };
    expect(splitAccountSettings('demo', value, { demo: ['AUDCAD'], darwinex: ['EURGBP'] })).toEqual({
      execution: { on: true, riskPct: 0.5, spreadSaving: true },
      variant: { fromHour: 9, target: 2, pairsOff: { demo: ['GBPJPY'], darwinex: ['EURGBP'] } },
      strategy: { pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10 },
    });
  });

  it('round-trips through compose', () => {
    const value: AccountSettingsValue = { ...ACCOUNT_DEFAULTS, on: true, target: 3, pairsOff: ['NZDJPY'] };
    const parts = splitAccountSettings('demo', value, null);
    expect(composeAccountSettings('demo', parts.execution, parts.variant, parts.strategy)).toEqual(value);
  });
});
