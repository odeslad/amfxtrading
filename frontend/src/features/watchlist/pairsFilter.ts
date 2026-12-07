import { sameSymbol } from '../journal/utils/position';

export type PairsOff = Record<string, string[]>;

interface BrokerPair {
  broker: string;
  symbol: string;
}

export const isPairOff = (pairsOff: PairsOff, item: BrokerPair): boolean =>
  (pairsOff[item.broker] ?? []).some(pair => sameSymbol(pair, item.symbol));

// Each broker's active pairs (Visibility), or the pairs in its items when its EA lists none.
export function pairsOfBrokers(items: BrokerPair[], active: Record<string, string[]>): Record<string, string[]> {
  const pairs: Record<string, string[]> = {};
  for (const item of items) {
    if (pairs[item.broker]) continue;
    pairs[item.broker] = active[item.broker] ?? [...new Set(items.filter(i => i.broker === item.broker).map(i => i.symbol))];
  }
  return pairs;
}

export const PAIRS_OFF_KEY = 'watchlist.pairsOff';
