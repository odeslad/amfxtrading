import { crossedFrom, withTarget } from '../watchlistFormat';
import { inPause } from '../../strategies/strategyRules';
import { signalTp, type CaseTps, type D1State, type Side } from '../../strategies/tpCase';
import { inVariant } from '../../strategies/crosses';
import type { StrategySettings, Variant } from '../../../lib/useStrategies';

// Spec 076: the Day R of stored days under a From hour and the TP of each signal's case (095), the same rules as the list;
// spec 093 adds the strategy's pause, skipped as the engine does.

export interface StatsSignal {
  day: string;
  broker: string;
  symbol: string;
  crossAt: string;
  r: number;
  mfeR: number | null;
  riskPips: number;
  direction?: Side | null;
  d1State?: D1State | null;
}

export interface StatsData {
  days: string[];
  signals: StatsSignal[];
}

export interface StatsFilter {
  fromHour: number;
  tps: CaseTps;
  pause?: { from: number; to: number };
}

export interface DayTotal {
  day: string;
  r: number;
}

export interface PairTotal {
  broker: string;
  symbol: string;
  r: number;
}

export interface StatsSummary {
  total: number;
  average: number | null;
  positive: number;
  negative: number;
  best: DayTotal | null;
  worst: DayTotal | null;
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

export const ALL_BROKERS = '';

// Spec 093: what a desk reads, one broker (or all) under a variant's pairs. Shared with Engine Stats (spec 102).
export const ofDesk = <T extends { broker: string; symbol: string }>(items: T[], broker: string, variant: Pick<Variant, 'pairs'>): T[] =>
  items.filter(item => (broker === ALL_BROKERS || item.broker === broker) && inVariant(variant, item.symbol));

export const deskFilter = (settings: Pick<StrategySettings, keyof CaseTps | 'pauseFrom' | 'pauseTo'>, variant: Pick<Variant, 'fromHour'>): StatsFilter =>
  ({ fromHour: variant.fromHour, tps: settings, pause: { from: settings.pauseFrom, to: settings.pauseTo } });

function counted(signals: StatsSignal[], { fromHour, tps, pause }: StatsFilter): { signal: StatsSignal; r: number }[] {
  return signals
    .filter(signal => crossedFrom(signal.crossAt, fromHour) && !(pause && inPause(signal.crossAt, pause.from, pause.to)))
    .map(signal => ({ signal, r: withTarget(signal.r, signal.mfeR, signalTp(tps, signal.direction ?? null, signal.d1State ?? null)) ?? 0 }));
}

// The R of each signal that passes the filters, in the order given.
export const signalRs = (signals: StatsSignal[], filter: StatsFilter): number[] => counted(signals, filter).map(c => c.r);

// Every stored day, 0R when nothing passed the filters; a day not stored has no entry.
export function dayTotals(data: StatsData, filter: StatsFilter): DayTotal[] {
  const sums = new Map<string, number>(data.days.map(day => [day, 0]));
  for (const { signal, r } of counted(data.signals, filter)) {
    if (sums.has(signal.day)) sums.set(signal.day, (sums.get(signal.day) ?? 0) + r);
  }
  return [...sums.entries()].map(([day, r]) => ({ day, r: round2(r) })).sort((a, b) => a.day.localeCompare(b.day));
}

export function pairTotals(data: StatsData, filter: StatsFilter): PairTotal[] {
  const sums = new Map<string, PairTotal>();
  for (const { signal, r } of counted(data.signals, filter)) {
    const key = `${signal.broker}|${signal.symbol}`;
    const pair = sums.get(key) ?? { broker: signal.broker, symbol: signal.symbol, r: 0 };
    sums.set(key, { ...pair, r: pair.r + r });
  }
  return [...sums.values()]
    .map(pair => ({ ...pair, r: round2(pair.r) }))
    .sort((a, b) => b.r - a.r || a.symbol.localeCompare(b.symbol) || a.broker.localeCompare(b.broker));
}

export function summaryOf(days: DayTotal[]): StatsSummary {
  const total = round2(days.reduce((sum, d) => sum + d.r, 0));
  const pick = (better: (a: number, b: number) => boolean): DayTotal | null =>
    days.reduce<DayTotal | null>((found, d) => (found === null || better(d.r, found.r) ? d : found), null);
  return {
    total,
    average: days.length === 0 ? null : round2(total / days.length),
    positive: days.filter(d => d.r > 0).length,
    negative: days.filter(d => d.r < 0).length,
    best: pick((a, b) => a > b),
    worst: pick((a, b) => a < b),
  };
}
