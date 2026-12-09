import { useEffect, useState } from 'react';
import type { D1State } from '../strategies/tpCase';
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
  daySignals: { direction: WatchDirection; crossAt: string; r: number; mfeR: number | null; riskPips: number }[];
  active: boolean;
  d1State: D1State | null;   // spec 095: the pair's daily trend that day
}

interface WatchlistMessage {
  type?: string;
  rows?: WatchlistRow[];
}

// Spec 073: today's watchlist, loaded once and kept current by the `watchlist` WS message;
// spec 075: a past day's (`live` false), loaded once.
export function useWatchlist(day: string, live: boolean): { rows: WatchlistRow[]; loading: boolean } {
  const [loaded, setLoaded] = useState<{ day: string; rows: WatchlistRow[] } | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    const setRows = (rows: WatchlistRow[]) => setLoaded({ day, rows });
    const path = live ? '/watchlist' : `/watchlist?${new URLSearchParams({ day }).toString()}`;
    const load = () => apiFetch<{ rows: WatchlistRow[] }>(path, { signal: ac.signal })
      .then(data => setRows(data.rows))
      .catch(() => { if (!ac.signal.aborted) setRows([]); });
    load();
    if (!live) return () => ac.abort();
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
  }, [day, live]);

  const current = loaded?.day === day ? loaded.rows : null;
  return { rows: current ?? [], loading: current === null };
}
