// Spec 092: the strategy types, in code. A strategy is a market reading: its moving
// averages, entry and stop are fixed here and shown as its legend.

export const DAY_TRADING = 'day-trading';

export interface StrategyType {
  id: string;
  name: string;
  legend: string[];
}

export const STRATEGIES: StrategyType[] = [
  {
    id: DAY_TRADING,
    name: 'Day trading',
    legend: [
      'Trend and zone: H1 EMA 24 / 48',
      'Signal: M5 EMA 12 / 24 cross with the trend, after the price touches the zone again',
      'Stop: the signal\'s stop (1R)',
      'Day end: 23:00 Madrid',
    ],
  },
];

export const strategyOf = (id: string): StrategyType | undefined => STRATEGIES.find(s => s.id === id);
