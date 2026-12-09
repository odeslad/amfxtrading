import type { Variant } from '../../lib/useStrategies';

// Spec 094: the pairs a variant can trade, the same list as the backend's; a broker symbol
// (EURUSD.r) is read by its first six letters.
export const CROSSES = [
  'AUDCAD', 'AUDJPY', 'AUDNZD', 'AUDUSD', 'CADJPY', 'EURAUD', 'EURCAD', 'EURGBP', 'EURJPY', 'EURNZD', 'EURUSD',
  'GBPAUD', 'GBPCAD', 'GBPJPY', 'GBPNZD', 'GBPUSD', 'NZDCAD', 'NZDJPY', 'NZDUSD', 'USDCAD', 'USDJPY',
];

export const crossOf = (symbol: string): string => symbol.slice(0, 6).toUpperCase();

export const inVariant = (variant: Pick<Variant, 'pairs'>, symbol: string): boolean => variant.pairs.includes(crossOf(symbol));
