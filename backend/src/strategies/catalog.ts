import type { EmaPeriods } from '../watchlist/periods';

// Spec 092: the strategy types, in code. A strategy is a market reading: its rules are fixed
// here and shown as its legend, with the EMA periods in use (spec 097).

export const DAY_TRADING = 'day-trading';

export interface StrategyType {
  id: string;
  name: string;
  legend: (periods: EmaPeriods) => string[];
}

export const STRATEGIES: StrategyType[] = [
  {
    id: DAY_TRADING,
    name: 'Day trading',
    legend: p => [
      `Trend and zone: H1 EMA ${p.h1Fast} / ${p.h1Slow}`,
      `Signal: M5 EMA ${p.m5Fast} / ${p.m5Slow} cross with the trend, after the price touches the zone with M5 against`,
      'Stop: the signal\'s stop (1R)',
      'Day end: 23:00 Madrid',
    ],
  },
];

// Spec 094: the pairs a variant can trade, and a broker symbol read as one of them.
export const CROSSES = [
  'AUDCAD', 'AUDJPY', 'AUDNZD', 'AUDUSD', 'CADJPY', 'EURAUD', 'EURCAD', 'EURGBP', 'EURJPY', 'EURNZD', 'EURUSD',
  'GBPAUD', 'GBPCAD', 'GBPJPY', 'GBPNZD', 'GBPUSD', 'NZDCAD', 'NZDJPY', 'NZDUSD', 'USDCAD', 'USDJPY',
];

export const crossOf = (symbol: string): string => symbol.slice(0, 6).toUpperCase();

export const strategyOf = (id: string): StrategyType | undefined => STRATEGIES.find(s => s.id === id);
