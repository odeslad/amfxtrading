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

export const isEngineMagic = (magic: number): boolean => magic === ENGINE_MAGIC;
