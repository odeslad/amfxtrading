import { describe, expect, it } from 'vitest';
import type { PersistedDrawing } from '../chart/DrawingTools';
import { EMPTY_BOOK, openPosition, placeOrder, resolve, type Book } from './backtestPositions';
import { SAVED_LOG_MAX, SESSION_VERSION, buildSessionData, readSessionData, type SessionSetup } from './backtestSessions';

const T0 = 1_780_000_000;
const setup: SessionSetup = { step: 'M5', timeframe: 'M5', split: true, rightTimeframe: 'H1', spread: '0.8' };
const line = { kind: 'line', time1: T0, price1: 1.1, time2: T0 + 300, price2: 1.2 } as PersistedDrawing;

const worked = (): Book => {
  const opened = openPosition(EMPTY_BOOK, { broker: 'darwinex', symbol: 'EURUSD', side: 'buy', bid: 1.1, spread: 0.0001, sl: 1.099, tp: 1.102, instant: T0 });
  const closed = resolve(opened, [{ time: T0, open: 1.1, high: 1.1025, low: 1.0995, close: 1.102 }], T0, T0 + 300, 300);
  return placeOrder(closed, { broker: 'darwinex', symbol: 'EURUSD', side: 'sell', bid: 1.102, spread: 0.0001, entry: 1.104, sl: 1.105, tp: null, instant: T0 + 300 });
};

describe('saved session data', () => {
  it('survives the trip to the backend and back', () => {
    const book = worked();
    const drawings = new Map([['EURUSD|M5', [line]], ['EURUSD|H1', []]]);
    const sent: unknown = JSON.parse(JSON.stringify(buildSessionData(setup, book, drawings)));
    const read = readSessionData(sent);
    expect(read).toEqual({ version: SESSION_VERSION, setup, book, drawings: { 'EURUSD|M5': [line] } });
    expect(read?.book.state.closed).toHaveLength(1);
    expect(read?.book.state.pending).toHaveLength(1);
    expect(read?.book.log).toHaveLength(3);
  });

  it('keeps only the most recent entries of the undo log', () => {
    const entry = (instant: number) => ({ instant, before: EMPTY_BOOK.state });
    const long: Book = { state: EMPTY_BOOK.state, log: Array.from({ length: SAVED_LOG_MAX + 25 }, (_, i) => entry(T0 + i)) };
    const { book } = buildSessionData(setup, long, new Map());
    expect(book.log).toHaveLength(SAVED_LOG_MAX);
    expect(book.log[0].instant).toBe(T0 + 25);
    expect(book.log[SAVED_LOG_MAX - 1].instant).toBe(T0 + SAVED_LOG_MAX + 24);
  });

  it('rejects another version and data that is not a session', () => {
    const good = buildSessionData(setup, worked(), new Map());
    expect(readSessionData({ ...good, version: SESSION_VERSION + 1 })).toBeNull();
    expect(readSessionData(null)).toBeNull();
    expect(readSessionData([])).toBeNull();
    expect(readSessionData({ ...good, setup: { ...setup, step: 'M1' } })).toBeNull();
    expect(readSessionData({ ...good, book: { state: good.book.state } })).toBeNull();
    expect(readSessionData({ ...good, book: { state: { ...good.book.state, closed: 'x' }, log: [] } })).toBeNull();
    expect(readSessionData({ ...good, book: { state: good.book.state, log: [{ instant: 'x', before: good.book.state }] } })).toBeNull();
    expect(readSessionData({ ...good, drawings: { 'EURUSD|M5': 'x' } })).toBeNull();
  });
});
