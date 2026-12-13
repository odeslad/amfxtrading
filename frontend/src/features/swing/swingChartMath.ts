import type { SwingTrade } from './useSwingTrades';

export interface ChartCandle {
  time: number;   // seconds, the candle's open on the candles' clock
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface LinePoint {
  time: number;
  value: number;
}

export const CANDLES_BEFORE = 100;
export const CANDLES_AFTER = 50;
// Candles loaded before the visible ones so the EMAs match the server's, which run over the whole history.
export const EMA_WARMUP = 500;
const H1_SEC = 3600;
const MAX_CANDLES = 5000;

export const tradeKey = (t: Pick<SwingTrade, 'broker' | 'symbol' | 'entryAt'>): string => `${t.broker}|${t.symbol}|${t.entryAt}`;

export const secondsOf = (iso: string): number => Math.floor(Date.parse(iso) / 1000);

// The chart page hides the flat candles a broker sends on Saturday and Sunday: so does this one.
export function withoutWeekend(candles: ChartCandle[]): ChartCandle[] {
  return candles.filter(c => {
    const day = new Date(c.time * 1000).getUTCDay();
    return day !== 0 && day !== 6;
  });
}

export interface SessionStart {
  time: number;
  weekly: boolean;   // the first candle after a weekend
}

// The first candle of each trading day: candle times run 1 h ahead of the broker's, so the
// 23:00 rollover is the change of UTC day. Expects the candles without weekend, oldest first.
export function sessionStarts(candles: ChartCandle[]): SessionStart[] {
  const starts: SessionStart[] = [];
  for (let i = 1; i < candles.length; i++) {
    const before = new Date(candles[i - 1].time * 1000);
    const now = new Date(candles[i].time * 1000);
    if (now.getUTCDate() === before.getUTCDate() && candles[i].time - candles[i - 1].time < 86_400) continue;
    starts.push({ time: candles[i].time, weekly: now.getUTCDay() < before.getUTCDay() });
  }
  return starts;
}

// The EMA the chart page draws: seeded with the average of the first `period` closes.
export function emaLine(candles: ChartCandle[], period: number): LinePoint[] {
  if (candles.length < period) return [];
  const k = 2 / (period + 1);
  let ema = candles.slice(0, period).reduce((sum, c) => sum + c.close, 0) / period;
  const line: LinePoint[] = [{ time: candles[period - 1].time, value: ema }];
  for (let i = period; i < candles.length; i++) {
    ema = candles[i].close * k + ema * (1 - k);
    line.push({ time: candles[i].time, value: ema });
  }
  return line;
}

// The TP price of the trade, null when its TP is off.
export function tpPrice(trade: Pick<SwingTrade, 'direction' | 'entryPrice' | 'stop' | 'tp'>): number | null {
  if (trade.tp <= 0) return null;
  const risk = Math.abs(trade.entryPrice - trade.stop);
  return trade.direction === 'buy' ? trade.entryPrice + trade.tp * risk : trade.entryPrice - trade.tp * risk;
}

// How many H1 candles to ask for from the entry on: every hour up to the exit (or now) plus the tail.
export function forwardLimit(entryAt: string, exitAt: string | null, nowMs: number): number {
  const untilSec = exitAt ? secondsOf(exitAt) : Math.floor(nowMs / 1000);
  const hours = Math.ceil((untilSec - secondsOf(entryAt)) / H1_SEC);
  return Math.min(MAX_CANDLES, Math.max(0, hours) + CANDLES_AFTER + 1);
}

// The candles from the entry on, cut 50 after the exit candle (weekends make the request overshoot).
export function untilAfterExit(forward: ChartCandle[], exitAt: string | null): ChartCandle[] {
  if (!exitAt) return forward;
  const exitSec = secondsOf(exitAt);
  const exitIndex = forward.findIndex(c => c.time >= exitSec);
  return exitIndex < 0 ? forward : forward.slice(0, exitIndex + CANDLES_AFTER + 1);
}
