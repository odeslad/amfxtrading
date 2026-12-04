import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { subscribe, subscribeResync } from '../../lib/ws';

export type WatchDirection = 'buy' | 'sell';

export interface WatchlistRow {
  broker: string;
  symbol: string;
  direction: WatchDirection;
  signals: number;
  enteredAt: string;
  h1FastPips: number;
  h1SlowPips: number;
  m5GapPips: number;
  m5: 'against' | 'favour';
  r: number | null;
  riskPips: number | null;
  resultPips: number | null;
  mfeR: number | null;
  mfePips: number | null;
  dayR: number | null;
  daySignals: { crossAt: string; r: number; mfeR: number | null; riskPips: number }[];
}

interface WatchlistMessage {
  type?: string;
  rows?: WatchlistRow[];
}

// Spec 073: the day's watchlist, loaded once and kept current by the `watchlist` WS message.
export function useWatchlist(): { rows: WatchlistRow[]; loading: boolean } {
  const [rows, setRows] = useState<WatchlistRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ac = new AbortController();
    const load = () => apiFetch<{ rows: WatchlistRow[] }>('/watchlist', { signal: ac.signal })
      .then(data => setRows(data.rows))
      .catch(() => {})
      .finally(() => setLoading(false));
    load();
    const stopMessages = subscribe(data => {
      const msg = data as WatchlistMessage;
      if (msg.type === 'watchlist' && Array.isArray(msg.rows)) setRows(msg.rows);
    });
    const stopResync = subscribeResync(load);
    return () => {
      stopMessages();
      stopResync();
      ac.abort();
    };
  }, []);

  return { rows, loading };
}
