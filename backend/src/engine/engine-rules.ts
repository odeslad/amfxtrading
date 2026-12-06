import type { Direction } from '../watchlist/watchlist-rules';

// Spec 077: the engine's rules, pure. Prices on the candles' clock and the broker's quotes.

// Every order of the engine carries it; the journal and the live tables mark it (gear icon).
export const ENGINE_MAGIC = 770077;
export const RISK_PCT = 0.5;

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

// The broker's session closes around 22:45 Madrid and its spread stays wide until well after 23:00:
// nothing opens from 22:45 to 02:00, and at 22:45 every entry is closed or cancelled.
const SESSION_END_MS = (23 * 60 + 45) * 60_000;
const OPEN_FROM_MS = 3 * HOUR_MS;
export const SPREAD_MAX_RATIO = 2;

const timeOfDay = (time: number): number => ((time % DAY_MS) + DAY_MS) % DAY_MS;

export const inOpeningHours = (crossAt: Date): boolean => {
  const t = timeOfDay(crossAt.getTime());
  return t >= OPEN_FROM_MS && t < SESSION_END_MS;
};

// m5Time is the open of the live M5 candle, on the candles' clock.
export const isSessionEnd = (m5Time: number): boolean => timeOfDay(m5Time) >= SESSION_END_MS;

// Too wide when above twice the average of the last minutes; with no average yet it is let through.
export const spreadTooWide = (spread: number, average: number | null): boolean =>
  average !== null && average > 0 && spread > SPREAD_MAX_RATIO * average;

export const isEngineMagic =(magic: number): boolean => magic === ENGINE_MAGIC;
