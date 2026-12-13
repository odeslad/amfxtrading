import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiFetch, apiSend } from './api';
import { subscribeResync } from './ws';
import { useWs } from './useWs';

// Spec 093: the strategies of spec 092, their settings and their variants; reloaded on
// the WS `strategies` message, so a change made on another device shows at once.

// Spec 097: the EMA periods of the strategy.
export interface EmaPeriods {
  d1Fast: number;
  d1Slow: number;
  h1Fast: number;
  h1Slow: number;
  m5Fast: number;
  m5Slow: number;
}

export const SWING_ID = 'swing';

export interface RecomputeStatus {
  running: true;
  done: number;
  total: number;
}

export type StopPlacement = 'candle' | 'ema';

export interface StrategySettings extends EmaPeriods {
  stopPlacement: StopPlacement;   // spec 106: read by swing only
  emaGapMin?: number | null;      // spec 107: pips, read by swing only; null = no limit
  emaGapMax?: number | null;
  pauseFrom: number;
  pauseTo: number;
  spreadRatio: number;
  spreadWindow: number;
  tpWithStrong: number;
  tpWithNormal: number;
  tpCounterNormal: number;
  tpCounterStrong: number;
}

export interface Variant {
  id: number;
  name: string;
  fromHour: number;
  pairs: string[];
  accounts: string[];
}

export type VariantInput = Omit<Variant, 'id' | 'accounts'>;

export interface Strategy {
  id: string;
  name: string;
  legend: string[];
  settings: StrategySettings;
  variants: Variant[];
  recompute: RecomputeStatus | null;   // spec 097: the watchlist being recomputed
}

export interface UseStrategies {
  strategies: Strategy[] | null;
  saveSettings: (strategyId: string, settings: StrategySettings) => Promise<void>;
  createVariant: (strategyId: string, input: VariantInput) => Promise<number>;
  updateVariant: (strategyId: string, id: number, input: VariantInput) => Promise<void>;
  // Resolves to the error text when the backend refuses (a name taken, a variant in use).
  deleteVariant: (strategyId: string, id: number) => Promise<string | null>;
}

const RECOMPUTE_POLL_MS = 3_000;

const path = (strategyId: string): string => `/strategies/${encodeURIComponent(strategyId)}`;

export function useStrategies(): UseStrategies {
  const [strategies, setStrategies] = useState<Strategy[] | null>(null);

  const reload = useCallback((signal?: AbortSignal) =>
    apiFetch<Strategy[]>('/strategies', { signal }).then(setStrategies).catch(() => {}), []);

  useEffect(() => {
    const ac = new AbortController();
    void reload(ac.signal);
    const stop = subscribeResync(() => { void reload(); });
    return () => { stop(); ac.abort(); };
  }, [reload]);

  const recomputing = strategies?.some(s => s.recompute !== null) ?? false;
  useEffect(() => {
    if (!recomputing) return;
    const timer = setInterval(() => { void reload(); }, RECOMPUTE_POLL_MS);
    return () => clearInterval(timer);
  }, [recomputing, reload]);

  useWs(useCallback((message: unknown) => {
    if ((message as { type?: string }).type === 'strategies') void reload();
  }, [reload]));

  const saveSettings = useCallback(async (strategyId: string, settings: StrategySettings) => {
    setStrategies(prev => prev?.map(s => (s.id === strategyId ? { ...s, settings } : s)) ?? prev);
    try {
      await apiSend(`${path(strategyId)}/settings`, 'PUT', settings);
    } finally {
      await reload();
    }
  }, [reload]);

  const createVariant = useCallback(async (strategyId: string, input: VariantInput) => {
    const created = await apiSend<{ id: number }>(`${path(strategyId)}/variants`, 'POST', input);
    await reload();
    return created.id;
  }, [reload]);

  const updateVariant = useCallback(async (strategyId: string, id: number, input: VariantInput) => {
    setStrategies(prev => prev?.map(s => (s.id !== strategyId ? s : {
      ...s, variants: s.variants.map(v => (v.id === id ? { ...v, ...input } : v)),
    })) ?? prev);
    await apiSend(`${path(strategyId)}/variants/${id}`, 'PUT', input);
  }, []);

  const deleteVariant = useCallback(async (strategyId: string, id: number) => {
    try {
      await apiSend(`${path(strategyId)}/variants/${id}`, 'DELETE');
      await reload();
      return null;
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) return err.message;
      throw err;
    }
  }, [reload]);

  return { strategies, saveSettings, createVariant, updateVariant, deleteVariant };
}
