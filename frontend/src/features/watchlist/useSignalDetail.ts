import { useEffect, useState } from 'react';
import type { D1State } from '../strategies/tpCase';
import { apiFetch, errorMessage } from '../../lib/api';
import { subscribe, subscribeResync } from '../../lib/ws';
import type { WatchDirection } from './useWatchlist';

export interface SignalDetail {
  direction: WatchDirection;
  crossAt: string;
  price: number;
  stop: number;
  riskPips: number;
  stoppedAt: string | null;
  open: boolean;
  mfeR: number | null;
  mfePips: number | null;
  bestAt: string;
  targetsAt: { r: number; at: string }[];
  maeR: number | null;
  maePips: number | null;
  maeAt: string;
  r: number | null;
  resultPips: number | null;
}

export interface SignalDetailResult {
  hasData: boolean;
  d1State: D1State | null;
  joined: { at: string; direction: WatchDirection } | null;
  signals: SignalDetail[];
}

export interface DetailQuery {
  broker: string;
  symbol: string;
  day: string;
}

interface CandleMessage {
  type?: string;
  broker?: string;
  symbol?: string;
  timeframe?: string;
}

const HOUR_MS = 3_600_000;
// The broker's clock is Madrid + 1 h all year: its date flips at 23:00 Madrid.
const BROKER_DATE = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens' });

export const brokerToday = (): string => BROKER_DATE.format(new Date());

// Signal times come on the candles' clock (broker time stored as UTC); Madrid is one hour behind.
export function madridTime(iso: string): string {
  const d = new Date(new Date(iso).getTime() - HOUR_MS);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

const keyOf = (q: DetailQuery): string => `${q.broker}|${q.symbol}|${q.day}`;

// Spec 074: every signal of one pair on one day; today's reloads at each M5 close of that pair.
export function useSignalDetail(query: DetailQuery): { detail: SignalDetailResult | null; loading: boolean; error: string | null } {
  const [loaded, setLoaded] = useState<{ key: string; detail: SignalDetailResult | null; error?: string } | null>(null);
  const { broker, symbol, day } = query;

  useEffect(() => {
    const ac = new AbortController();
    const key = keyOf({ broker, symbol, day });
    const params = new URLSearchParams({ broker, symbol, day }).toString();
    const load = () => apiFetch<SignalDetailResult>(`/watchlist/detail?${params}`, { signal: ac.signal })
      .then(detail => setLoaded({ key, detail }))
      .catch(err => { if (!ac.signal.aborted) setLoaded(prev => (prev?.key === key && prev.detail ? prev : { key, detail: null, error: errorMessage(err) })); });
    load();
    if (day !== brokerToday()) return () => ac.abort();
    const stopMessages = subscribe(data => {
      const msg = data as CandleMessage;
      if (msg.type === 'candle' && msg.broker === broker && msg.symbol === symbol && msg.timeframe === 'M5') load();
    });
    const stopResync = subscribeResync(load);
    return () => {
      stopMessages();
      stopResync();
      ac.abort();
    };
  }, [broker, symbol, day]);

  const current = loaded?.key === keyOf(query) ? loaded : null;
  return { detail: current?.detail ?? null, loading: current === null, error: current?.error ?? null };
}
