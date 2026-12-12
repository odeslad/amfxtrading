import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { useWs } from '../../lib/useWs';
import type { StatsRange } from '../watchlist/stats/useWatchlistStats';
import type { SwingTrade } from './useSwingTrades';

const EMPTY: SwingTrade[] = [];

// Spec 100: the swing trades closed in a range, every broker; reloaded when the server says they changed.
export function useSwingStats({ from, to }: StatsRange, enabled: boolean): { trades: SwingTrade[]; loading: boolean; error: boolean } {
  const key = `${from}|${to}`;
  const [loaded, setLoaded] = useState<{ key: string; trades: SwingTrade[]; error: boolean } | null>(null);
  const [version, setVersion] = useState(0);

  useWs(useCallback((message: unknown) => {
    if (enabled && (message as { type?: string }).type === 'swing_trades_updated') setVersion(v => v + 1);
  }, [enabled]));

  useEffect(() => {
    if (!enabled || !from || !to || from > to) return;
    const ac = new AbortController();
    apiFetch<SwingTrade[]>(`/swing/trades?${new URLSearchParams({ from, to }).toString()}`, { signal: ac.signal })
      .then(trades => setLoaded({ key, trades, error: false }))
      .catch(() => { if (!ac.signal.aborted) setLoaded({ key, trades: EMPTY, error: true }); });
    return () => ac.abort();
  }, [enabled, from, to, key, version]);

  const current = loaded?.key === key ? loaded : null;
  return { trades: current?.trades ?? EMPTY, loading: enabled && current === null && from <= to, error: current?.error ?? false };
}
