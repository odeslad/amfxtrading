import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import type { SwingTrade } from './useSwingTrades';
import { CANDLES_BEFORE, forwardLimit, secondsOf, untilAfterExit, withoutWeekend, type ChartCandle } from './swingChartMath';

interface RawCandle {
  openTime: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface Loaded {
  key: string;
  candles: ChartCandle[] | null;   // null: the request failed
}

const parse = (raw: RawCandle[]): ChartCandle[] =>
  withoutWeekend(raw.map(c => ({ time: Math.floor(new Date(c.openTime).getTime() / 1000), open: c.open, high: c.high, low: c.low, close: c.close })));

// Spec 100: the H1 candles around one swing trade, 100 before its entry to 50 after its exit
// (to the last one while it is open). Loaded once per trade, when its panel opens.
export function useSwingCandles(trade: SwingTrade): { candles: ChartCandle[]; loading: boolean; failed: boolean } {
  const { broker, symbol, entryAt, exitAt } = trade;
  const key = `${broker}|${symbol}|${entryAt}|${exitAt ?? ''}`;
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    const entrySec = secondsOf(entryAt);
    const path = (params: Record<string, string>): string =>
      `/candles?${new URLSearchParams({ broker, symbol, tf: 'H1', ...params }).toString()}`;
    Promise.all([
      apiFetch<RawCandle[]>(path({ limit: String(CANDLES_BEFORE), before: String(entrySec) }), { signal: ac.signal }),
      apiFetch<RawCandle[]>(path({ limit: String(forwardLimit(entryAt, exitAt, Date.now())), after: String(entrySec - 1) }), { signal: ac.signal }),
    ])
      .then(([before, forward]) => {
        const candles = [...parse(before), ...untilAfterExit(parse(forward), exitAt)].sort((a, b) => a.time - b.time);
        setLoaded({ key, candles });
      })
      .catch(() => { if (!ac.signal.aborted) setLoaded({ key, candles: null }); });
    return () => ac.abort();
  }, [key, broker, symbol, entryAt, exitAt]);

  const current = loaded?.key === key ? loaded : null;
  return { candles: current?.candles ?? [], loading: current === null, failed: current !== null && current.candles === null };
}
