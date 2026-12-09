// Spec 092: an engine account's settings are its own execution settings, its variant's
// selection and its strategy's settings, read together as one value.

import type { CaseTps } from '../watchlist/d1-state';

export interface AccountSettingsValue extends CaseTps {
  on: boolean;
  fromHour: number;
  spreadSaving: boolean;
  riskPct: number;
  pauseFrom: number;
  pauseTo: number;
  spreadRatio: number;
  spreadWindow: number;
  pairs: string[];
}

export interface ExecutionSettings {
  on: boolean;
  riskPct: number;
  spreadSaving: boolean;
}

// Spec 095: the four TPs by the signal's case against the D1 trend belong to the strategy.
export interface StrategySettingsValue extends CaseTps {
  pauseFrom: number;
  pauseTo: number;
  spreadRatio: number;
  spreadWindow: number;
}


export const ACCOUNT_DEFAULTS: AccountSettingsValue = {
  on: false, fromHour: 23, spreadSaving: true, riskPct: 0.5, pauseFrom: 22 * 60 + 45, pauseTo: 2 * 60, spreadRatio: 2, spreadWindow: 10, pairs: [],
  tpWithStrong: 0, tpWithNormal: 0, tpCounterNormal: 0, tpCounterStrong: 0,
};

export const STRATEGY_DEFAULTS: StrategySettingsValue = {
  pauseFrom: ACCOUNT_DEFAULTS.pauseFrom, pauseTo: ACCOUNT_DEFAULTS.pauseTo, spreadRatio: ACCOUNT_DEFAULTS.spreadRatio, spreadWindow: ACCOUNT_DEFAULTS.spreadWindow,
  tpWithStrong: 0, tpWithNormal: 0, tpCounterNormal: 0, tpCounterStrong: 0,
};

// Spec 094: the variant's pairs, the same on every broker; a malformed value reads as none.
export function pairsOf(pairs: unknown): string[] {
  return Array.isArray(pairs) ? pairs.filter((p): p is string => typeof p === 'string') : [];
}

// An account without a variant is off, whatever its execution settings say.
export function composeAccountSettings(
  execution: ExecutionSettings | null,
  variant: { fromHour: number; pairs: unknown } | null,
  strategy: StrategySettingsValue,
): AccountSettingsValue {
  if (!execution || !variant) return { ...ACCOUNT_DEFAULTS, ...strategy };
  return {
    on: execution.on, riskPct: execution.riskPct, spreadSaving: execution.spreadSaving,
    fromHour: variant.fromHour, pairs: pairsOf(variant.pairs),
    ...strategy,
  };
}
