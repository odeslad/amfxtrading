import type { NotebookTrade } from '../../lib/useNotebook';

const pad = (value: number): string => String(value).padStart(2, '0');

export const tradeTime = (iso: string): string => {
  const date = new Date(iso);
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
};

export const tradeSide = (trade: NotebookTrade): 'Buy' | 'Sell' => (trade.type === 0 ? 'Buy' : 'Sell');

export const tradeResult = (trade: NotebookTrade): string => `${trade.result >= 0 ? '+' : ''}${trade.result.toFixed(2)}`;

export const formatBytes = (bytes: number): string =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
