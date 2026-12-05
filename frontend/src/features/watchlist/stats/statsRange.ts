import { brokerToday } from '../useSignalDetail';

const DAY_MS = 86_400_000;
export const DEFAULT_RANGE_DAYS = 30;

export const addDays = (iso: string, days: number): string =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;

// The last `days` closed days: up to yesterday on the broker's calendar.
export function lastDays(days: number): { from: string; to: string } {
  const to = addDays(brokerToday(), -1);
  return { from: addDays(to, -(days - 1)), to };
}

export const shortDay = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export const rLabel = (r: number): string => `${r > 0 ? '+' : ''}${r.toFixed(2)}R`;
