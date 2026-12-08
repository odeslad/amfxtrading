import { sameSymbol } from '../journal/utils/position';

export type PairsOff = Record<string, string[]>;

interface BrokerPair {
  broker: string;
  symbol: string;
}

export const isPairOff = (pairsOff: PairsOff, item: BrokerPair): boolean =>
  (pairsOff[item.broker] ?? []).some(pair => sameSymbol(pair, item.symbol));
