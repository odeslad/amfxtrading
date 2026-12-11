import { useCallback, useState } from 'react';
import { useWs } from '../../lib/useWs';

export interface AccountProfit {
  profit: number;
  currency: string;
}

interface AccountMessage {
  type: string;
  broker: string;
  account?: { profit?: number; currency?: string };
}

const isAccountMessage = (data: unknown): data is AccountMessage =>
  typeof data === 'object' && data !== null && (data as AccountMessage).type === 'account';

// Live floating profit of the pinned brokers only, so other accounts cause no render.
export function usePinnedAccountProfit(brokers: string[]): Map<string, AccountProfit> {
  const [profits, setProfits] = useState<Map<string, AccountProfit>>(new Map());

  const handle = useCallback((data: unknown) => {
    if (!isAccountMessage(data) || !brokers.includes(data.broker)) return;
    const profit = data.account?.profit;
    if (typeof profit !== 'number') return;
    const currency = data.account?.currency ?? '';
    setProfits(prev => {
      const old = prev.get(data.broker);
      if (old && old.profit === profit && old.currency === currency) return prev;
      return new Map(prev).set(data.broker, { profit, currency });
    });
  }, [brokers]);

  useWs(handle);
  return profits;
}
