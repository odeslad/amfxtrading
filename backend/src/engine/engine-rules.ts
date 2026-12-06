import type { Direction } from '../watchlist/watchlist-rules';

// Spec 077: the engine's rules, pure. Prices on the candles' clock and the broker's quotes.

// Every order of the engine carries it; the journal and the live tables mark it (gear icon).
export const ENGINE_MAGIC = 770077;

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const DAY_START_HOUR = 23;
const PRICE_EPSILON = 1e-7;

export type EntryOrder = { kind: 'market' } | { kind: 'limit'; price: number };

// A cross time (candles' clock: the day starts at its midnight = 23:00 Madrid) at or after a Madrid hour.
export const crossedFrom = (crossAt: Date, hour: number): boolean =>
  crossAt.getTime() % DAY_MS >= ((hour - DAY_START_HOUR + 24) % 24) * HOUR_MS;

// At market when the price is already at the signal price or better; otherwise a limit there.
export function entryOrder(direction: Direction, signalPrice: number, bid: number, ask: number, spreadSaving: boolean): EntryOrder {
  if (!spreadSaving) return { kind: 'market' };
  const atPrice = direction === 'buy' ? ask <= signalPrice : bid >= signalPrice;
  return atPrice ? { kind: 'market' } : { kind: 'limit', price: signalPrice };
}

// The take profit T risks away from the signal price; none with the Target off.
export function targetPrice(direction: Direction, price: number, stop: number, target: number): number | null {
  if (!(target > 0)) return null;
  const risk = Math.abs(price - stop);
  return direction === 'buy' ? price + target * risk : price - target * risk;
}

// A pending limit is dropped once the price touches the signal's stop.
export const limitStillValid = (direction: Direction, stop: number, bid: number, ask: number): boolean =>
  direction === 'buy' ? bid > stop : ask < stop;

const differs = (a: number, b: number): boolean => Math.abs(a - b) > PRICE_EPSILON * Math.max(1, Math.abs(a));

// The trader moved the stop or the take profit of an engine order by hand.
export function isManualChange(expected: { sl: number; tp: number | null }, position: { sl: number; tp: number }): boolean {
  return differs(expected.sl, position.sl) || differs(expected.tp ?? 0, position.tp);
}

// Spec 080: the tunable rules and the values each one may take. Pause hours in minutes of the Madrid clock.
const quarterHours = (from: number, to: number): number[] =>
  Array.from({ length: (to - from) / 15 + 1 }, (_, i) => from + i * 15);
export const RISK_OPTIONS = [0.25, 0.5, 0.75, 1, 1.5, 2];
export const PAUSE_FROM_OPTIONS = quarterHours(20 * 60, 22 * 60 + 45);
export const PAUSE_TO_OPTIONS = quarterHours(0, 6 * 60);
export const SPREAD_RATIO_OPTIONS = [0, 1.5, 2, 3];
export const SPREAD_WINDOW_OPTIONS = [5, 10, 15, 30];
export const MAX_SPREAD_WINDOW_MIN = Math.max(...SPREAD_WINDOW_OPTIONS);

// The broker's session closes around 22:45 Madrid: at 22:45 every entry is closed or cancelled (fixed).
const SESSION_END_MS = (23 * 60 + 45) * 60_000;
const MINUTE_MS = 60_000;

// A Madrid clock minute on the candles' day clock, which starts at 23:00 Madrid.
const dayClockMs = (madridMinutes: number): number => ((madridMinutes - DAY_START_HOUR * 60 + 1440) % 1440) * MINUTE_MS;

export const clockText = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

const timeOfDay = (time: number): number => ((time % DAY_MS) + DAY_MS) % DAY_MS;

// New trades only between the end of the pause (pauseTo) and its start (pauseFrom), never past the close.
export const inOpeningHours = (crossAt: Date, pauseFrom: number, pauseTo: number): boolean => {
  const t = timeOfDay(crossAt.getTime());
  return t >= dayClockMs(pauseTo) && t < Math.min(dayClockMs(pauseFrom), SESSION_END_MS);
};

// m5Time is the open of the live M5 candle, on the candles' clock.
export const isSessionEnd = (m5Time: number): boolean => timeOfDay(m5Time) >= SESSION_END_MS;

// Too wide when above ratio × the average of the last minutes; ratio 0 = Off; with no average yet it is let through.
export const spreadTooWide = (spread: number, average: number | null, ratio: number): boolean =>
  ratio > 0 && average !== null && average > 0 && spread > ratio * average;

export const isEngineMagic =(magic: number): boolean => magic === ENGINE_MAGIC;
