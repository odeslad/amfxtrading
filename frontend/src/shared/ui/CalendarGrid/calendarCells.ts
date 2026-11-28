export interface CalendarCell {
  key: string;
  day: number;
  outside: boolean;
  today: boolean;
}

const pad = (value: number): string => String(value).padStart(2, '0');

export const dayKey = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function startOfWeek(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function cellsFrom(start: Date, count: number, month: number | null, now: Date): CalendarCell[] {
  const todayKey = dayKey(now);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    const key = dayKey(date);
    return { key, day: date.getDate(), outside: month !== null && date.getMonth() !== month, today: key === todayKey };
  });
}

export function monthCells(year: number, month: number, now = new Date()): CalendarCell[] {
  const start = startOfWeek(new Date(year, month, 1));
  const last = new Date(year, month + 1, 0);
  const end = startOfWeek(last);
  const weeks = Math.round((end.getTime() - start.getTime()) / (7 * 86_400_000)) + 1;
  return cellsFrom(start, weeks * 7, month, now);
}

export function weekCells(anyDay: Date, now = new Date()): CalendarCell[] {
  return cellsFrom(startOfWeek(anyDay), 7, null, now);
}
