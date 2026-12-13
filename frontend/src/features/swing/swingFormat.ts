import type { SwingTrade } from './useSwingTrades';

const DAY_MS = 86_400_000;

const two = (n: number): string => String(n).padStart(2, '0');

// JPY pairs use 3 decimals, everything else 5.
export const pricePrecision = (symbol: string): number => (symbol.toUpperCase().includes('JPY') ? 3 : 5);
export const priceText = (symbol: string, price: number): string => price.toFixed(pricePrecision(symbol));

// Trade times come on the candles' clock (broker time stored as UTC) and are shown as they are.
export function dayText(iso: string): string {
  const d = new Date(iso);
  return `${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)}`;
}

export function stampText(iso: string): string {
  const d = new Date(iso);
  return `${dayText(iso)} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
}

// Whole calendar days from the entry to `until` (an ISO time or a YYYY-MM-DD day).
export function daysBetween(entryAt: string, until: string): number {
  const start = Math.floor(Date.parse(entryAt) / DAY_MS);
  const end = Math.floor(Date.parse(until) / DAY_MS);
  return Math.max(0, end - start);
}

export const mfeText = (mfeR: number): string => `${mfeR.toFixed(2)}R`;

// Zero or negative; a trade from before spec 106 has none and reads as zero.
export const maeText = (maeR: number | undefined): string => `${(maeR ?? 0).toFixed(2)}R`;

export const totalR = (trades: Pick<SwingTrade, 'r'>[]): number =>
  Math.round(trades.reduce((sum, t) => sum + (t.r ?? 0), 0) * 100) / 100;
