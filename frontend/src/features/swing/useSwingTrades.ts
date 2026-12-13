import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { addSwingSubscription, removeSwingSubscription, subscribe, subscribeResync } from '../../lib/ws';
import { brokerToday } from '../watchlist/useSignalDetail';

export type SwingExit = 'stop' | 'tp' | 'ema';

export interface SwingTrade {
  id: number;
  broker: string;
  symbol: string;
  direction: 'buy' | 'sell';
  d1Case: 'strong' | 'normal';
  entryAt: string;
  entryPrice: number;
  stop: number;
  tp: number;                // R; 0 = Off
  exitAt: string | null;
  exitPrice: number | null;
  exitReason: SwingExit | null;
  r: number | null;          // an open trade: its R at the last bid, null with no bid yet
  mfeR: number;
  maeR?: number;             // spec 106: the furthest against before the MFE, zero or negative
}

export interface SwingTrades {
  open: SwingTrade[];
  closed: SwingTrade[];
  loading: boolean;
}

interface SwingMessage {
  type?: string;
  trades?: SwingTrade[];
}

export const CLOSED_MONTHS = 3;
const EMPTY: SwingTrade[] = [];

const closedPath = (): string => {
  const to = brokerToday();
  const start = new Date(to);
  start.setUTCMonth(start.getUTCMonth() - CLOSED_MONTHS);
  const from = start.toISOString().slice(0, 10);
  return `/swing/trades?${new URLSearchParams({ from, to }).toString()}`;
};

// Spec 100: the open swing trades and the ones closed in the last 3 months. While `enabled`, the
// socket asks for `swing_open` (live R and MFE) and both lists reload on `swing_trades_updated`.
export function useSwingTrades(enabled: boolean): SwingTrades {
  const [data, setData] = useState<{ open: SwingTrade[]; closed: SwingTrade[] } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const ac = new AbortController();
    const load = () => Promise.all([
      apiFetch<SwingTrade[]>('/swing/open', { signal: ac.signal }),
      apiFetch<SwingTrade[]>(closedPath(), { signal: ac.signal }),
    ])
      .then(([open, closed]) => setData({ open, closed }))
      .catch(() => { if (!ac.signal.aborted) setData(prev => prev ?? { open: [], closed: [] }); });
    void load();
    addSwingSubscription();
    const stopMessages = subscribe(message => {
      const msg = message as SwingMessage;
      if (msg.type === 'swing_trades_updated') void load();
      const { trades } = msg;
      if (msg.type === 'swing_open' && Array.isArray(trades)) setData(prev => (prev ? { ...prev, open: trades } : prev));
    });
    const stopResync = subscribeResync(() => { void load(); });
    return () => {
      stopMessages();
      stopResync();
      removeSwingSubscription();
      ac.abort();
    };
  }, [enabled]);

  return { open: data?.open ?? EMPTY, closed: data?.closed ?? EMPTY, loading: enabled && data === null };
}
