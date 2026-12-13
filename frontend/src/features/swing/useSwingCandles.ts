import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import type { SwingTrade } from './useSwingTrades';
import { CANDLES_BEFORE, EMA_WARMUP, forwardLimit, secondsOf, untilAfterExit, withoutWeekend, type ChartCandle } from './swingChartMath';

interface RawCandle {
  openTime: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface Loaded {
  key: string;
  history: ChartCandle[] | null;   // null: the request failed
  candles: ChartCandle[];
}

const parse = (raw: RawCandle[]): ChartCandle[] =>
  raw.map(c => ({ time: Math.floor(new Date(c.openTime).getTime() / 1000), open: c.open, high: c.high, low: c.low, close: c.close }));

// Spec 100: the H1 candles around one swing trade, 100 before its entry to 50 after its exit
// (to the last one while it is open). Loaded once per trade, when its panel opens. `history` adds
// the warm-up candles and keeps the weekend ones: the EMAs are computed on it, as the server does.
export function useSwingCandles(trade: SwingTrade): { candles: ChartCandle[]; history: ChartCandle[]; loading: boolean; failed: boolean } {
  const { broker, symbol, entryAt, exitAt } = trade;
  const key = `${broker}|${symbol}|${entryAt}|${exitAt ?? ''}`;
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    const entrySec = secondsOf(entryAt);
    const path = (params: Record<string, string>): string =>
      `/candles?${new URLSearchParams({ broker, symbol, tf: 'H1', ...params }).toString()}`;
    Promise.all([
      apiFetch<RawCandle[]>(path({ limit: String(CANDLES_BEFORE + EMA_WARMUP), before: String(entrySec) }), { signal: ac.signal }),
      apiFetch<RawCandle[]>(path({ limit: String(forwardLimit(entryAt, exitAt, Date.now())), after: String(entrySec - 1) }), { signal: ac.signal }),
    ])
      .then(([before, forward]) => {
        const earlier = parse(before).sort((a, b) => a.time - b.time);
        const history = [...earlier, ...untilAfterExit(parse(forward), exitAt)].sort((a, b) => a.time - b.time);
        const firstVisible = earlier[Math.max(0, earlier.length - CANDLES_BEFORE)]?.time ?? entrySec;
        setLoaded({ key, history, candles: withoutWeekend(history.filter(c => c.time >= firstVisible)) });
      })
      .catch(() => { if (!ac.signal.aborted) setLoaded({ key, history: null, candles: [] }); });
    return () => ac.abort();
  }, [key, broker, symbol, entryAt, exitAt]);

  const current = loaded?.key === key ? loaded : null;
  return { candles: current?.candles ?? [], history: current?.history ?? [], loading: current === null, failed: current !== null && current.history === null };
}
