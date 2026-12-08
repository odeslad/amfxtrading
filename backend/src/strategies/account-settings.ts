// Spec 092: an engine account's settings are its own execution settings, its variant's
// selection and its strategy's settings, read together as one value.

export interface AccountSettingsValue {
  on: boolean;
  fromHour: number;
  target: number;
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

export interface StrategySettingsValue {
  pauseFrom: number;
  pauseTo: number;
  spreadRatio: number;
  spreadWindow: number;
}


export const ACCOUNT_DEFAULTS: AccountSettingsValue = {
  on: false, fromHour: 23, target: 0, spreadSaving: true, riskPct: 0.5, pauseFrom: 22 * 60 + 45, pauseTo: 2 * 60, spreadRatio: 2, spreadWindow: 10, pairs: [],
};

export const STRATEGY_DEFAULTS: StrategySettingsValue = {
  pauseFrom: ACCOUNT_DEFAULTS.pauseFrom, pauseTo: ACCOUNT_DEFAULTS.pauseTo, spreadRatio: ACCOUNT_DEFAULTS.spreadRatio, spreadWindow: ACCOUNT_DEFAULTS.spreadWindow,
};

// Spec 094: the variant's pairs, the same on every broker; a malformed value reads as none.
export function pairsOf(pairs: unknown): string[] {
  return Array.isArray(pairs) ? pairs.filter((p): p is string => typeof p === 'string') : [];
}

// An account without a variant is off, whatever its execution settings say.
export function composeAccountSettings(
  execution: ExecutionSettings | null,
  variant: { fromHour: number; target: number; pairs: unknown } | null,
  strategy: StrategySettingsValue,
): AccountSettingsValue {
  if (!execution || !variant) return { ...ACCOUNT_DEFAULTS, ...strategy };
  return {
    on: execution.on, riskPct: execution.riskPct, spreadSaving: execution.spreadSaving,
    fromHour: variant.fromHour, target: variant.target, pairs: pairsOf(variant.pairs),
    ...strategy,
  };
}
