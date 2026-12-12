import { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api';
import type { StatsData } from './statsMath';

export interface StatsRange {
  from: string;
  to: string;
}

const EMPTY: StatsData = { days: [], signals: [] };

// Spec 076: the stored signals of the closed days in a range, every broker.
// Spec 097: `recomputing` turning off reloads the stored days just rewritten.
// Spec 100: `enabled` false loads nothing (the desk is on another strategy's stats).
export function useWatchlistStats({ from, to }: StatsRange, recomputing = false, enabled = true): { data: StatsData; loading: boolean; error: boolean } {
  const key = `${from}|${to}`;
  const [loaded, setLoaded] = useState<{ key: string; data: StatsData; error: boolean } | null>(null);

  useEffect(() => {
    if (!enabled || !from || !to || from > to) return;
    const ac = new AbortController();
    apiFetch<StatsData>(`/watchlist/stats?${new URLSearchParams({ from, to }).toString()}`, { signal: ac.signal })
      .then(data => setLoaded({ key, data, error: false }))
      .catch(() => { if (!ac.signal.aborted) setLoaded({ key, data: EMPTY, error: true }); });
    return () => ac.abort();
  }, [from, to, key, recomputing, enabled]);

  const current = loaded?.key === key ? loaded : null;
  return { data: current?.data ?? EMPTY, loading: enabled && current === null && from <= to, error: current?.error ?? false };
}
