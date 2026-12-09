import type { StrategySettings } from '../../lib/useStrategies';

// Spec 095: a signal's case against its pair's D1 trend picks one of the strategy's four TPs;
// the same rule as the backend's engine.

export type D1State = 'strong_bull' | 'bull' | 'bear' | 'strong_bear';
export type TpCase = 'with_strong' | 'with_normal' | 'counter_normal' | 'counter_strong';
export type Side = 'buy' | 'sell';
export type CaseTps = Pick<StrategySettings, 'tpWithStrong' | 'tpWithNormal' | 'tpCounterNormal' | 'tpCounterStrong'>;

export const TP_CASES: { case: TpCase; key: keyof CaseTps; label: string; example: string }[] = [
  { case: 'with_strong', key: 'tpWithStrong', label: 'With, strong', example: 'buy in strong bullish' },
  { case: 'with_normal', key: 'tpWithNormal', label: 'With, normal', example: 'buy in bullish' },
  { case: 'counter_normal', key: 'tpCounterNormal', label: 'Counter, normal', example: 'buy in bearish' },
  { case: 'counter_strong', key: 'tpCounterStrong', label: 'Counter, strong', example: 'buy in strong bearish' },
];

export const D1_LABELS: Record<D1State, string> = {
  strong_bull: 'Strong bull', bull: 'Bull', bear: 'Bear', strong_bear: 'Strong bear',
};

export function caseOf(direction: Side, state: D1State | null): TpCase {
  if (state === null) return 'with_normal';
  const bullish = state === 'bull' || state === 'strong_bull';
  const strong = state === 'strong_bull' || state === 'strong_bear';
  if ((direction === 'buy') === bullish) return strong ? 'with_strong' : 'with_normal';
  return strong ? 'counter_strong' : 'counter_normal';
}

export const tpOf = (tps: CaseTps, tpCase: TpCase): number => tps[TP_CASES.find(c => c.case === tpCase)!.key];

// The TP a signal takes; an old stored signal without a direction takes the with, normal one.
export const signalTp = (tps: CaseTps, direction: Side | null, state: D1State | null): number =>
  direction === null ? tps.tpWithNormal : tpOf(tps, caseOf(direction, state));

export const anyTp = (tps: CaseTps): boolean => TP_CASES.some(c => tps[c.key] > 0);
