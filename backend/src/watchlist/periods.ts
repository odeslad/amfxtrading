import { db } from '../db/client';
import { DAY_TRADING } from '../strategies/catalog';

// Spec 097: the EMA periods of the day trading strategy, kept in memory for the watchlist
// rules. Stored in the strategy settings; a change goes through setPeriods.

export interface EmaPeriods {
  d1Fast: number;
  d1Slow: number;
  h1Fast: number;
  h1Slow: number;
  m5Fast: number;
  m5Slow: number;
}

export const DEFAULT_PERIODS: EmaPeriods = { d1Fast: 50, d1Slow: 200, h1Fast: 24, h1Slow: 48, m5Fast: 12, m5Slow: 24 };

export const PERIOD_KEYS = ['d1Fast', 'd1Slow', 'h1Fast', 'h1Slow', 'm5Fast', 'm5Slow'] as const;

const MIN_WARMUP_CANDLES = 300;
const MIN_WARMUP_DAYS = 600;
const WARMUP_FACTOR = 3;

let current: EmaPeriods = DEFAULT_PERIODS;

export const getPeriods = (): EmaPeriods => current;

export function setPeriods(periods: EmaPeriods): void {
  current = periods;
}

export const periodsKey = (p: EmaPeriods): string => `${p.d1Fast}/${p.d1Slow}·${p.h1Fast}/${p.h1Slow}·${p.m5Fast}/${p.m5Slow}`;

export const periodsOf = (value: EmaPeriods): EmaPeriods =>
  ({ d1Fast: value.d1Fast, d1Slow: value.d1Slow, h1Fast: value.h1Fast, h1Slow: value.h1Slow, m5Fast: value.m5Fast, m5Slow: value.m5Slow });

export const samePeriods = (a: EmaPeriods, b: EmaPeriods): boolean => PERIOD_KEYS.every(k => a[k] === b[k]);

// Candles loaded before a day so the slow EMA settles: three times its period, at least the old fixed warm-up.
export const warmupCandles = (p: EmaPeriods): number => Math.max(MIN_WARMUP_CANDLES, WARMUP_FACTOR * Math.max(p.h1Slow, p.m5Slow));
// Calendar days of D1 candles; the weekends make the span longer than the candle count.
export const warmupDays = (p: EmaPeriods): number => Math.max(MIN_WARMUP_DAYS, WARMUP_FACTOR * p.d1Slow);

export async function loadPeriods(): Promise<EmaPeriods> {
  const row = await db.strategySettings.findUnique({ where: { strategy: DAY_TRADING } });
  current = row ? periodsOf(row) : DEFAULT_PERIODS;
  return current;
}
