import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, isAbortError } from '../../lib/api';
import { parseCandles, type Candle, type RawCandle } from '../chart/candles';

const BLOCK = 2000;
// Candles kept loaded on each side of the instant, so a step does not wait for the network.
const MARGIN = 300;

interface CandleWindow {
  key: string;
  candles: Candle[];
  hasOlder: boolean;
  hasNewer: boolean;
}

export interface ReplayCandles {
  candles: Candle[];
  loaded: boolean;
  hasOlder: boolean;
  hasNewer: boolean;
  loadOlder: () => void;
}

const EMPTY: Candle[] = [];

export const fetchCandles = async (
  broker: string,
  symbol: string,
  timeframe: string,
  query: string,
  signal?: AbortSignal,
): Promise<Candle[]> => {
  const pair = `broker=${encodeURIComponent(broker)}&symbol=${encodeURIComponent(symbol)}&tf=${timeframe}`;
  return parseCandles(await apiFetch<RawCandle[]>(`/candles?${pair}&${query}`, { signal }));
};

// The stored candles of one timeframe around the replay instant. A new session (or another
// pair or timeframe) loads a block on each side of the instant; more is loaded as it moves.
export function useReplayCandles(
  broker: string,
  symbol: string,
  timeframe: string,
  sessionId: number,
  instant: number | null,
  margin: number = MARGIN,
): ReplayCandles {
  const active = instant !== null && !!broker && !!symbol;
  const key = active ? `${broker}|${symbol}|${timeframe}|${sessionId}` : '';
  const [loadedWindow, setLoadedWindow] = useState<CandleWindow>({ key: '', candles: EMPTY, hasOlder: false, hasNewer: false });
  const keyRef = useRef(key);
  const instantRef = useRef(instant);
  const busyRef = useRef({ older: false, newer: false });
  const windowRef = useRef(loadedWindow);
  useEffect(() => {
    keyRef.current = key;
    instantRef.current = instant;
    windowRef.current = loadedWindow;
  }, [key, instant, loadedWindow]);

  useEffect(() => {
    const around = instantRef.current;
    if (!key || around === null) return;
    const ac = new AbortController();
    busyRef.current = { older: false, newer: false };
    Promise.all([
      fetchCandles(broker, symbol, timeframe, `limit=${BLOCK}&before=${around}`, ac.signal),
      fetchCandles(broker, symbol, timeframe, `limit=${BLOCK}&after=${around - 1}`, ac.signal),
    ])
      .then(([older, newer]) => {
        setLoadedWindow({ key, candles: [...older, ...newer], hasOlder: older.length === BLOCK, hasNewer: newer.length === BLOCK });
      })
      .catch(err => {
        if (!isAbortError(err)) setLoadedWindow({ key, candles: EMPTY, hasOlder: false, hasNewer: false });
      });
    return () => ac.abort();
  }, [key, broker, symbol, timeframe]);

  const loaded = loadedWindow.key === key && key !== '';
  const current = loaded ? loadedWindow : null;

  const extend = useCallback((side: 'older' | 'newer') => {
    const shown = windowRef.current;
    const requestKey = shown.key;
    if (!requestKey || requestKey !== keyRef.current || shown.candles.length === 0 || busyRef.current[side]) return;
    busyRef.current[side] = true;
    const edge = side === 'older' ? shown.candles[0].time : shown.candles[shown.candles.length - 1].time;
    const query = side === 'older' ? `limit=${BLOCK}&before=${edge}` : `limit=${BLOCK}&after=${edge}`;
    fetchCandles(broker, symbol, timeframe, query)
      .then(more => {
        setLoadedWindow(now => {
          if (now.key !== requestKey) return now;
          return side === 'older'
            ? { ...now, candles: [...more.filter(c => c.time < now.candles[0].time), ...now.candles], hasOlder: more.length === BLOCK }
            : { ...now, candles: [...now.candles, ...more.filter(c => c.time > now.candles[now.candles.length - 1].time)], hasNewer: more.length === BLOCK };
        });
      })
      .catch(() => {})
      .finally(() => {
        if (keyRef.current === requestKey) busyRef.current[side] = false;
      });
  }, [broker, symbol, timeframe]);

  const loadOlder = useCallback(() => extend('older'), [extend]);

  useEffect(() => {
    if (!current || instant === null) return;
    const firstAhead = current.candles.findIndex(c => c.time >= instant);
    const behind = firstAhead < 0 ? current.candles.length : firstAhead;
    const ahead = current.candles.length - behind;
    if (current.hasNewer && ahead < margin) extend('newer');
    if (current.hasOlder && behind < margin) extend('older');
  }, [current, instant, extend, margin]);

  return {
    candles: current?.candles ?? EMPTY,
    loaded,
    hasOlder: current?.hasOlder ?? false,
    hasNewer: current?.hasNewer ?? false,
    loadOlder,
  };
}
