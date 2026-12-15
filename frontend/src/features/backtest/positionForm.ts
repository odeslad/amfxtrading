import type { Position } from '../journal/utils/position';
import { DISPLAY_TIME_SHIFT_SEC } from '../chart/candles';
import type { BacktestPosition, Side } from './backtestPositions';

// `entry` is the price of a pending order; null for a position at the current price.
export type PositionFormState =
  | { mode: 'new'; side: Side; entry: string | null; sl: string; tp: string }
  | { mode: 'edit'; id: number; entry: string | null; sl: string; tp: string };

// The draft of the new position form travels to the chart as one more position, with this id.
export const DRAFT_ID = 0;

export const parseSl = (text: string): number => {
  const value = Number.parseFloat(text);
  return Number.isFinite(value) && value > 0 ? value : 0;
};

export const parseTp = (text: string): number | null => {
  const value = Number.parseFloat(text);
  return Number.isFinite(value) && value > 0 ? value : null;
};

export const fmtR = (r: number): string => `${r >= 0 ? '+' : '−'}${Math.abs(r).toFixed(2)} R`;

// The order types of the chart: market 0/1, limit 2/3, stop 4/5 (buy, sell).
const orderType = (position: BacktestPosition): number => {
  const sell = position.side === 'buy' ? 0 : 1;
  if (position.kind === undefined) return sell;
  return (position.kind === 'limit' ? 2 : 4) + sell;
};

export const sideLabel = (position: Pick<BacktestPosition, 'side' | 'kind'>): string =>
  `${position.side === 'buy' ? 'Buy' : 'Sell'}${position.kind ? ` ${position.kind}` : ''}`;

const pad = (value: number): string => String(value).padStart(2, '0');

export const instantText = (instant: number): string => {
  const d = new Date((instant - DISPLAY_TIME_SHIFT_SEC) * 1000);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};

// The shape the chart draws. The open time lands on the candle that ended at the opening instant.
export const toChartPosition = (position: BacktestPosition, draft = false): Position => {
  const d = new Date((position.openInstant - 1) * 1000);
  const openTime = draft
    ? ''
    : `${d.getUTCFullYear()}.${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  return {
    ticket: position.id,
    broker: position.broker,
    symbol: position.symbol,
    type: orderType(position),
    lots: 0,
    openPrice: position.entry,
    sl: position.sl,
    tp: position.tp ?? 0,
    profit: 0,
    swap: 0,
    commission: 0,
    openTime,
  };
};
