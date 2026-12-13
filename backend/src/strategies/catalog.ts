import type { StrategySettingsValue } from './account-settings';

// Spec 092: the strategy types, in code. A strategy is a market reading: its rules are fixed
// here and shown as its legend, with its own EMA periods (spec 097) and, for swing, its TPs (spec 100).

export const DAY_TRADING = 'day-trading';
export const SWING = 'swing';

export interface StrategyType {
  id: string;
  name: string;
  legend: (settings: StrategySettingsValue) => string[];
  listed: boolean;   // unlisted types stay out of GET /strategies until their page exists
}

const tpText = (r: number): string => (r > 0 ? `${r}R` : 'none');

const pipsText = (pips: number): string => `${pips} ${pips === 1 ? 'pip' : 'pips'}`;

// Spec 107: the swing EMA gap limits as a legend line; none when both are empty.
function gapLegend(min: number | null, max: number | null): string[] {
  if (min === null && max === null) return [];
  const range = min !== null && max !== null ? `${min} to ${pipsText(max)}` : min !== null ? `at least ${pipsText(min)}` : `at most ${pipsText(max!)}`;
  return [`EMA gap: ${range} between the H1 EMAs before the cross`];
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
    listed: true,
  },
  {
    id: SWING,
    name: 'Swing',
    legend: p => [
      `Trend: D1 EMA ${p.d1Fast} / ${p.d1Slow}, buys when bullish and sells when bearish`,
      `Signal: H1 EMA ${p.h1Fast} / ${p.h1Slow} cross at the candle close`,
      ...gapLegend(p.emaGapMin, p.emaGapMax),
      p.stopPlacement === 'ema'
        ? `Stop: H1 EMA ${p.h1Fast} at its last valley or peak before the cross (1R)`
        : `Stop: the low or high of the H1 candles around EMA ${p.h1Fast}'s last valley or peak (1R)`,
      `TP: ${tpText(p.tpWithStrong)} on a strong D1 case, ${tpText(p.tpWithNormal)} on a normal one`,
      `Exit: the TP, or an H1 close beyond EMA ${p.h1Slow} after two higher daily lows`,
    ],
    listed: true,
  },
];

// Spec 094: the pairs a variant can trade, and a broker symbol read as one of them.
export const CROSSES = [
  'AUDCAD', 'AUDJPY', 'AUDNZD', 'AUDUSD', 'CADJPY', 'EURAUD', 'EURCAD', 'EURGBP', 'EURJPY', 'EURNZD', 'EURUSD',
  'GBPAUD', 'GBPCAD', 'GBPJPY', 'GBPNZD', 'GBPUSD', 'NZDCAD', 'NZDJPY', 'NZDUSD', 'USDCAD', 'USDJPY',
];

export const crossOf = (symbol: string): string => symbol.slice(0, 6).toUpperCase();

export const strategyOf = (id: string): StrategyType | undefined => STRATEGIES.find(s => s.id === id);
