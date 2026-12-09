export const pips = (value: number): string => `${value > 0 ? '+' : ''}${value.toFixed(1)} p`;
export const rText = (r: number | null): string => (r === null ? '—' : `${r > 0 ? '+' : ''}${r.toFixed(2)}R`);
export const optionalPips = (value: number | null): string => (value === null ? '—' : pips(value));
export const riskText = (value: number | null): string => (value === null ? '—' : `${value.toFixed(1)} p`);
export const rowKey = (row: { broker: string; symbol: string }): string => `${row.broker}|${row.symbol}`;

export const TARGETS = [0, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// With a target, a signal whose MFE reached it counts as closed there.
export const withTarget = (r: number | null, mfeR: number | null, target: number): number | null =>
  target > 0 && mfeR !== null && mfeR >= target ? target : r;

export const DAY_START_HOUR = 23;
export const FROM_HOURS = Array.from({ length: 24 }, (_, i) => (DAY_START_HOUR + i) % 24);

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

// A cross time (candles' clock, the day starts at its midnight = 23:00 Madrid) at or after a Madrid hour.
export const crossedFrom = (crossAt: string, hour: number): boolean =>
  Date.parse(crossAt) % DAY_MS >= ((hour - DAY_START_HOUR + 24) % 24) * HOUR_MS;

export const hourLabel = (hour: number): string => `${String(hour).padStart(2, '0')}:00`;

// Spec 098: the side the row's earlier signals went when the H1 trend turned during the day.
export function turnedFrom(row: { direction: 'buy' | 'sell'; daySignals: { direction: 'buy' | 'sell' }[] }): 'buy' | 'sell' | null {
  return row.daySignals.some(s => s.direction !== row.direction) ? (row.direction === 'buy' ? 'sell' : 'buy') : null;
}
