export const pips = (value: number): string => `${value > 0 ? '+' : ''}${value.toFixed(1)} p`;
export const rText = (r: number | null): string => (r === null ? '—' : `${r > 0 ? '+' : ''}${r.toFixed(2)}R`);
export const optionalPips = (value: number | null): string => (value === null ? '—' : pips(value));
export const riskText = (value: number | null): string => (value === null ? '—' : `${value.toFixed(1)} p`);
export const rowKey = (row: { broker: string; symbol: string }): string => `${row.broker}|${row.symbol}`;

export const TARGETS = [0, 1, 1.5, 2, 3, 4, 5];

// With a target, a signal whose MFE reached it counts as closed there.
export const withTarget = (r: number | null, mfeR: number | null, target: number): number | null =>
  target > 0 && mfeR !== null && mfeR >= target ? target : r;
