import { useCallback, useEffect, useState } from 'react';
import { apiFetch, apiSend } from '../../../lib/api';

// Spec 076: the user's saved stats configs, saved as a whole list.

export interface StatsConfig {
  id?: number;
  name: string;
  broker: string | null;
  fromHour: number;
  target: number;
  rangeDays: number;
}

export interface StatsConfigs {
  configs: StatsConfig[];
  save: (next: StatsConfig[]) => Promise<StatsConfig[]>;
}

export function useStatsConfigs(): StatsConfigs {
  const [configs, setConfigs] = useState<StatsConfig[]>([]);

  useEffect(() => {
    const ac = new AbortController();
    apiFetch<StatsConfig[]>('/watchlist/stats-configs', { signal: ac.signal }).then(setConfigs).catch(() => {});
    return () => ac.abort();
  }, []);

  const save = useCallback(async (next: StatsConfig[]) => {
    const saved = await apiSend<StatsConfig[]>('/watchlist/stats-configs', 'PUT', { configs: next });
    setConfigs(saved);
    return saved;
  }, []);

  return { configs, save };
}
