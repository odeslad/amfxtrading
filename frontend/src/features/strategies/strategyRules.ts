import type { StrategySettings, Variant } from '../../lib/useStrategies';
import { pauseLabel, spreadLabel } from '../engine/engineOptions';

// Spec 093: the engine's timing rule on the front, so the watchlist counts what the engine trades.

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const DAY_START_MINUTES = 23 * 60;
// The broker's session closes around 22:45 Madrid: no entry after it (fixed, as in the engine).
const SESSION_END_MS = (23 * 60 + 45) * MINUTE_MS;

// A Madrid clock minute on the candles' day clock, which starts at 23:00 Madrid.
const dayClockMs = (madridMinutes: number): number => ((madridMinutes - DAY_START_MINUTES + 1440) % 1440) * MINUTE_MS;

const timeOfDay = (time: number): number => ((time % DAY_MS) + DAY_MS) % DAY_MS;

// Outside the opening hours: before the end of the pause, from its start, or past the close.
export function inPause(crossAt: string, pauseFrom: number, pauseTo: number): boolean {
  const t = timeOfDay(Date.parse(crossAt));
  return !(t >= dayClockMs(pauseTo) && t < Math.min(dayClockMs(pauseFrom), SESSION_END_MS));
}

export const pauseText = (s: StrategySettings): string => pauseLabel(s.pauseFrom, s.pauseTo);

export const spreadText = (s: StrategySettings): string => spreadLabel(s.spreadRatio, s.spreadWindow);

// A swing variant has no From hour (spec 100): its pairs count instead.
export const variantText = (v: Variant, withFrom = true): string =>
  (withFrom ? `${v.name} · From ${String(v.fromHour).padStart(2, '0')}` : `${v.name} · ${v.pairs.length} ${v.pairs.length === 1 ? 'pair' : 'pairs'}`);

