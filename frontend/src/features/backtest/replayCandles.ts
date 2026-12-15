import { DISPLAY_TIME_SHIFT_SEC, TF_SECONDS, isHiddenWeekendBar, type Candle } from '../chart/candles';

export const STEP_TIMEFRAMES = ['M5', 'M15', 'H1', 'H4', 'D1', 'W1'] as const;
export type StepTimeframe = (typeof STEP_TIMEFRAMES)[number];

const RANDOM_DATE_ATTEMPTS = 50;
const DAY_SEC = 86400;

const closeOf = (candle: Candle, timeframe: string): number => candle.time + TF_SECONDS[timeframe];

// The date the chart shows for a candle time, as YYYY-MM-DD.
export const displayDate = (timeSec: number): string =>
  new Date((timeSec - DISPLAY_TIME_SHIFT_SEC) * 1000).toISOString().slice(0, 10);

const isDisplayWeekend = (timeSec: number): boolean => {
  const day = new Date((timeSec - DISPLAY_TIME_SHIFT_SEC) * 1000).getUTCDay();
  return day === 0 || day === 6;
};

// The candles a step can land on: the chart hides weekend bars, so a step never stops on one.
export const steppable = (candles: Candle[], timeframe: string): Candle[] =>
  candles.filter(c => !isHiddenWeekendBar(c.time, timeframe));

export const nextInstant = (stepCandles: Candle[], stepTimeframe: string, instant: number): number | null => {
  const next = stepCandles.find(c => closeOf(c, stepTimeframe) > instant);
  return next ? closeOf(next, stepTimeframe) : null;
};

export const previousInstant = (stepCandles: Candle[], stepTimeframe: string, instant: number): number | null => {
  for (let i = stepCandles.length - 1; i >= 0; i--) {
    const close = closeOf(stepCandles[i], stepTimeframe);
    if (close < instant) return close;
  }
  return null;
};

const mergeCandles = (time: number, parts: Candle[]): Candle => ({
  time,
  open: parts[0].open,
  high: Math.max(...parts.map(c => c.high)),
  low: Math.min(...parts.map(c => c.low)),
  close: parts[parts.length - 1].close,
});

// What a chart draws at the instant: its candles closed by then, plus the candle that was
// still open, rebuilt from the step candles so it holds nothing later than the instant.
export const candlesAtInstant = (
  chartCandles: Candle[],
  chartTimeframe: string,
  stepCandles: Candle[],
  stepTimeframe: string,
  instant: number,
): Candle[] => {
  const closed = chartCandles.filter(c => closeOf(c, chartTimeframe) <= instant);
  const open = chartCandles.find(c => c.time < instant && closeOf(c, chartTimeframe) > instant);
  if (!open) return closed;
  const parts = stepCandles.filter(c => c.time >= open.time && closeOf(c, stepTimeframe) <= instant);
  return parts.length === 0 ? closed : [...closed, mergeCandles(open.time, parts)];
};

// The instant for a date at the start time (both in the chart's clock): the close of the first
// step candle that ends at or after it, or null when that candle belongs to another day.
export const instantForDate = (
  date: string,
  startTime: string,
  stepCandles: Candle[],
  stepTimeframe: string,
): number | null => {
  const target = Date.parse(`${date}T${startTime}:00Z`) / 1000 + DISPLAY_TIME_SHIFT_SEC;
  if (!Number.isFinite(target)) return null;
  const candle = stepCandles.find(c => closeOf(c, stepTimeframe) >= target);
  if (!candle) return null;
  const close = closeOf(candle, stepTimeframe);
  return displayDate(close - 1) === date ? close : null;
};

// A random weekday inside the history, as YYYY-MM-DD; null when the range has none.
export const randomDate = (firstSec: number, lastSec: number, random: () => number = Math.random): string | null => {
  if (lastSec < firstSec) return null;
  for (let attempt = 0; attempt < RANDOM_DATE_ATTEMPTS; attempt++) {
    const pick = firstSec + Math.floor(random() * (lastSec - firstSec + 1));
    if (!isDisplayWeekend(pick)) return displayDate(pick);
  }
  for (let time = firstSec; time <= lastSec; time += DAY_SEC) {
    if (!isDisplayWeekend(time)) return displayDate(time);
  }
  return null;
};
