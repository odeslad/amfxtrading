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
  pairsOff: string[];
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

export type PairsOffByBroker = Record<string, string[]>;

export interface VariantValue {
  fromHour: number;
  target: number;
  pairsOff: PairsOffByBroker;
}

export const ACCOUNT_DEFAULTS: AccountSettingsValue = {
  on: false, fromHour: 23, target: 0, spreadSaving: true, riskPct: 0.5, pauseFrom: 22 * 60 + 45, pauseTo: 2 * 60, spreadRatio: 2, spreadWindow: 10, pairsOff: [],
};

export const STRATEGY_DEFAULTS: StrategySettingsValue = {
  pauseFrom: ACCOUNT_DEFAULTS.pauseFrom, pauseTo: ACCOUNT_DEFAULTS.pauseTo, spreadRatio: ACCOUNT_DEFAULTS.spreadRatio, spreadWindow: ACCOUNT_DEFAULTS.spreadWindow,
};

// The variant's pairs off for one broker; a malformed value reads as none.
export function pairsOffOf(pairsOff: unknown, broker: string): string[] {
  if (typeof pairsOff !== 'object' || pairsOff === null) return [];
  const list = (pairsOff as Record<string, unknown>)[broker];
  return Array.isArray(list) ? list.filter((p): p is string => typeof p === 'string') : [];
}

// An account without a variant is off, whatever its execution settings say.
export function composeAccountSettings(
  broker: string,
  execution: ExecutionSettings | null,
  variant: { fromHour: number; target: number; pairsOff: unknown } | null,
  strategy: StrategySettingsValue,
): AccountSettingsValue {
  if (!execution || !variant) return { ...ACCOUNT_DEFAULTS, ...strategy };
  return {
    on: execution.on, riskPct: execution.riskPct, spreadSaving: execution.spreadSaving,
    fromHour: variant.fromHour, target: variant.target, pairsOff: pairsOffOf(variant.pairsOff, broker),
    ...strategy,
  };
}

// The old one-account body, split into the three levels it now lives in.
export function splitAccountSettings(broker: string, value: AccountSettingsValue, currentPairsOff: unknown): {
  execution: ExecutionSettings;
  variant: VariantValue;
  strategy: StrategySettingsValue;
} {
  const pairsOff: PairsOffByBroker = { ...(typeof currentPairsOff === 'object' && currentPairsOff !== null ? currentPairsOff as PairsOffByBroker : {}), [broker]: value.pairsOff };
  return {
    execution: { on: value.on, riskPct: value.riskPct, spreadSaving: value.spreadSaving },
    variant: { fromHour: value.fromHour, target: value.target, pairsOff },
    strategy: { pauseFrom: value.pauseFrom, pauseTo: value.pauseTo, spreadRatio: value.spreadRatio, spreadWindow: value.spreadWindow },
  };
}
