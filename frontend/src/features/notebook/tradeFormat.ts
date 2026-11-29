import type { NotebookTrade } from '../../lib/useNotebook';
import { SHORT_MONTHS } from './notebookDates';

const pad = (value: number): string => String(value).padStart(2, '0');

const tradeTime = (iso: string): string => {
  const date = new Date(iso);
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
};

const tradeDay = (iso: string): string => {
  const date = new Date(iso);
  return `${date.getUTCDate()} ${SHORT_MONTHS[date.getUTCMonth()]}`;
};

export const tradeDateTime = (iso: string): string => `${tradeDay(iso)} ${tradeTime(iso)}`;

export const tradeSpan = ({ openTime, closeTime }: NotebookTrade): string => {
  const sameDay = openTime.slice(0, 10) === closeTime.slice(0, 10);
  return `${tradeDateTime(openTime)} → ${sameDay ? tradeTime(closeTime) : tradeDateTime(closeTime)}`;
};

export const tradeSide = (trade: NotebookTrade): 'Buy' | 'Sell' => (trade.type === 0 ? 'Buy' : 'Sell');

export const tradeResult = (trade: NotebookTrade): string => `${trade.result >= 0 ? '+' : ''}${trade.result.toFixed(2)}`;

export const formatBytes = (bytes: number): string =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
