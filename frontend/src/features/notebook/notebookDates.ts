import { dayKey, startOfWeek } from '../../shared/ui';

export type NotebookView = 'month' | 'week' | 'day';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const SHORT_MONTHS = MONTHS.map((name) => name.slice(0, 3));
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseDayKey(key: string | null): Date | null {
  if (!key || !DAY_RE.test(key)) return null;
  const [year, month, day] = key.split('-').map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  return dayKey(date) === key ? date : null;
}

export const addDays = (date: Date, days: number): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export function shiftDate(date: Date, view: NotebookView, step: number): Date {
  if (view === 'month') return new Date(date.getFullYear(), date.getMonth() + step, 1);
  return addDays(date, view === 'week' ? step * 7 : step);
}

export function viewLabel(date: Date, view: NotebookView, short: boolean): string {
  const year = date.getFullYear();
  if (view === 'month') return `${(short ? SHORT_MONTHS : MONTHS)[date.getMonth()]} ${year}`;
  if (view === 'day') return `${short ? WEEKDAYS[date.getDay()]!.slice(0, 3) : WEEKDAYS[date.getDay()]} ${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${year}`;
  const start = startOfWeek(date);
  const end = addDays(start, 6);
  const startMonth = start.getMonth() === end.getMonth() ? '' : ` ${SHORT_MONTHS[start.getMonth()]}`;
  return `${start.getDate()}${startMonth} – ${end.getDate()} ${SHORT_MONTHS[end.getMonth()]} ${end.getFullYear()}`;
}

export const shortDayLabel = (key: string): string => {
  const date = parseDayKey(key);
  return date ? `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]!.toUpperCase()}` : key;
};
