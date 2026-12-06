import { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api';
import type { StatsRange } from '../../watchlist/stats/useWatchlistStats';
import type { EngineStatsData } from './engineStatsMath';

const EMPTY: EngineStatsData = { days: [], trades: [] };

// Spec 083: the engine's closed trades of a range, one account or all.
export function useEngineStats({ from, to }: StatsRange, broker: string): { data: EngineStatsData; loading: boolean; error: boolean } {
  const key = `${from}|${to}|${broker}`;
  const [loaded, setLoaded] = useState<{ key: string; data: EngineStatsData; error: boolean } | null>(null);

  useEffect(() => {
    if (!from || !to || from > to) return;
    const ac = new AbortController();
    const query = new URLSearchParams({ from, to, ...(broker ? { broker } : {}) });
    apiFetch<EngineStatsData>(`/engine/stats?${query.toString()}`, { signal: ac.signal })
      .then(data => setLoaded({ key, data, error: false }))
      .catch(() => { if (!ac.signal.aborted) setLoaded({ key, data: EMPTY, error: true }); });
    return () => ac.abort();
  }, [from, to, broker, key]);

  const current = loaded?.key === key ? loaded : null;
  return { data: current?.data ?? EMPTY, loading: current === null && from <= to, error: current?.error ?? false };
}
