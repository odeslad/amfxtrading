import { describe, expect, it } from 'vitest';
import type { Candle } from '../chart/candles';
import {
  EMPTY_BOOK, answerTie, closeManually, currentR, modifyError, modifyPosition, openError, openPosition,
  resolve, sealBook, totalR, undoTo, type Book, type NewPosition,
} from './backtestPositions';

const T0 = 1_800_000_000;
const SPREAD = 0.0001;
// The n-th M5 candle after T0: it closes at T0 + n * 300.
const m5 = (n: number, high: number, low: number): Candle => ({ time: T0 + (n - 1) * 300, open: low, high, low, close: high });
const at = (n: number): number => T0 + n * 300;

const order = (over: Partial<NewPosition> = {}): NewPosition => ({
  broker: 'darwinex', symbol: 'EURUSD', side: 'buy', bid: 1.1, spread: SPREAD, sl: 1.099, tp: 1.1021, instant: T0, ...over,
});
const buy = (over: Partial<NewPosition> = {}): Book => openPosition(EMPTY_BOOK, order(over));
const sell = (over: Partial<NewPosition> = {}): Book =>
  openPosition(EMPTY_BOOK, order({ side: 'sell', sl: 1.1011, tp: 1.098, ...over }));

describe('openError', () => {
  it('accepts a buy with the SL below the price and the TP above the entry', () => {
    expect(openError('buy', 1.1, SPREAD, 1.099, 1.102)).toBeNull();
    expect(openError('buy', 1.1, SPREAD, 1.099, null)).toBeNull();
  });

  it('rejects a buy without SL, with the SL not below the price or the TP not above the entry', () => {
    expect(openError('buy', 1.1, SPREAD, 0, null)).toMatch(/required/);
    expect(openError('buy', 1.1, SPREAD, 1.1, null)).toMatch(/stop loss/);
    expect(openError('buy', 1.1, SPREAD, 1.099, 1.1001)).toMatch(/take profit/);
  });

  it('checks a sell against the price plus the spread and against its entry', () => {
    expect(openError('sell', 1.1, SPREAD, 1.1011, 1.098)).toBeNull();
    expect(openError('sell', 1.1, SPREAD, 1.1001, null)).toMatch(/stop loss/);
    expect(openError('sell', 1.1, SPREAD, 1.1011, 1.1)).toMatch(/take profit/);
  });
});

describe('openPosition', () => {
  it('enters a buy at the price plus the spread and a sell at the price', () => {
    expect(buy().state.open[0]).toMatchObject({ id: 1, entry: 1.1001, sl: 1.099, initialSl: 1.099, tp: 1.1021, openInstant: T0 });
    expect(sell().state.open[0]).toMatchObject({ entry: 1.1, sl: 1.1011 });
  });

  it('opens nothing with levels that are not valid', () => {
    expect(buy({ sl: 1.2 })).toBe(EMPTY_BOOK);
  });

  it('keeps several positions open at once with their own ids', () => {
    const book = openPosition(buy(), order({ side: 'sell', sl: 1.1011, tp: null }));
    expect(book.state.open.map(p => p.id)).toEqual([1, 2]);
  });
});

describe('modifyPosition', () => {
  it('moves the levels and keeps the initial SL for the R', () => {
    const book = modifyPosition(buy(), 1, 1.1005, 1.1, 1.103, at(1));
    expect(book.state.open[0]).toMatchObject({ sl: 1.1, tp: 1.103, initialSl: 1.099 });
  });

  it('rejects a level that would close the position at once', () => {
    const book = buy();
    expect(modifyError(book.state.open[0], 1.1005, 1.1005, null)).toMatch(/at once/);
    expect(modifyError(book.state.open[0], 1.1005, 1.099, 1.1004)).toMatch(/at once/);
    expect(modifyPosition(book, 1, 1.1005, 1.1005, null, at(1))).toBe(book);
  });

  it('checks a sell with the spread added', () => {
    const position = sell().state.open[0];
    expect(modifyError(position, 1.1, 1.10005, null)).toMatch(/at once/);
    expect(modifyError(position, 1.1, 1.1002, 1.0999)).toBeNull();
  });
});

describe('closeManually', () => {
  it('closes a buy at the price and a sell at the price plus the spread', () => {
    const bought = closeManually(buy(), 1, 1.1012, at(2)).state.closed[0];
    expect(bought).toMatchObject({ exit: 1.1012, exitInstant: at(2), reason: 'manual' });
    expect(bought.r).toBeCloseTo(1, 6);
    const sold = closeManually(sell(), 1, 1.0988, at(2)).state.closed[0];
    expect(sold.exit).toBeCloseTo(1.0989, 10);
    expect(sold.r).toBeCloseTo(1, 6);
  });
});

describe('resolve', () => {
  it('closes a buy at its SL when the low reaches it: -1 R', () => {
    const book = resolve(buy(), [m5(1, 1.1005, 1.0995), m5(2, 1.1, 1.0989)], T0, at(2));
    expect(book.state.open).toEqual([]);
    expect(book.state.closed[0]).toMatchObject({ exit: 1.099, exitInstant: at(2), reason: 'sl' });
    expect(book.state.closed[0].r).toBeCloseTo(-1, 6);
  });

  it('closes a buy at its TP when the high reaches it', () => {
    const trade = resolve(buy(), [m5(1, 1.1021, 1.0995)], T0, at(1)).state.closed[0];
    expect(trade).toMatchObject({ exit: 1.1021, reason: 'tp' });
    expect(trade.r).toBeCloseTo(1.8182, 3);
  });

  it('checks a sell with the spread added to the high and the low', () => {
    // High 1.1010 + spread reaches the SL at 1.1011.
    expect(resolve(sell(), [m5(1, 1.101, 1.0995)], T0, at(1)).state.closed[0]).toMatchObject({ exit: 1.1011, reason: 'sl' });
    // Low 1.0980 + spread stays above the TP at 1.0980.
    expect(resolve(sell(), [m5(1, 1.1005, 1.098)], T0, at(1)).state.open).toHaveLength(1);
    expect(resolve(sell(), [m5(1, 1.1005, 1.0979)], T0, at(1)).state.closed[0]).toMatchObject({ exit: 1.098, reason: 'tp' });
  });

  it('walks the candles in order: what is touched first wins', () => {
    const candles = [m5(1, 1.1005, 1.0995), m5(2, 1.1022, 1.1), m5(3, 1.1, 1.098)];
    expect(resolve(buy(), candles, T0, at(3)).state.closed[0]).toMatchObject({ reason: 'tp', exitInstant: at(2) });
  });

  it('only looks at the candles that closed after the start and up to the end', () => {
    const candles = [m5(0, 1.2, 1), m5(1, 1.1005, 1.0995), m5(2, 1.2, 1)];
    expect(resolve(buy(), candles, T0, at(1)).state.open).toHaveLength(1);
  });

  it('uses the level the position has at that moment, not the initial one', () => {
    const moved = modifyPosition(buy(), 1, 1.1005, 1.1002, 1.1021, at(1));
    const trade = resolve(moved, [m5(2, 1.1006, 1.1001)], at(1), at(2)).state.closed[0];
    expect(trade).toMatchObject({ exit: 1.1002, reason: 'sl' });
    // Entry 1.1001, exit 1.1002, risk 0.0011 against the initial SL.
    expect(trade.r).toBeCloseTo(0.0909, 3);
  });

  it('leaves a tie when one candle touches the SL and the TP, and goes on with the others', () => {
    const two = openPosition(buy(), order({ sl: 1.09, tp: null }));
    const book = resolve(two, [m5(1, 1.1025, 1.0985), m5(2, 1.1, 1.0895)], T0, at(2));
    expect(book.state.ties).toEqual([{ positionId: 1, instant: at(1) }]);
    expect(book.state.open.map(p => p.id)).toEqual([1]);
    expect(book.state.closed[0]).toMatchObject({ id: 2, reason: 'sl', exitInstant: at(2) });
  });

  it('does not check again a position that waits for its tie', () => {
    const book = resolve(buy(), [m5(1, 1.1025, 1.0985), m5(2, 1.1, 1.09)], T0, at(2));
    expect(book.state.open).toHaveLength(1);
    expect(book.state.ties).toHaveLength(1);
  });
});

describe('answerTie', () => {
  const tied = resolve(buy(), [m5(1, 1.1025, 1.0985)], T0, at(1));

  it('closes at the SL or at the TP, at the candle of the tie', () => {
    expect(answerTie(tied, 1, 'sl').state.closed[0]).toMatchObject({ exit: 1.099, reason: 'sl', exitInstant: at(1) });
    expect(answerTie(tied, 1, 'tp').state.closed[0]).toMatchObject({ exit: 1.1021, reason: 'tp', exitInstant: at(1) });
    expect(answerTie(tied, 1, 'tp').state.ties).toEqual([]);
  });

  it('does nothing for a position without a tie', () => {
    expect(answerTie(buy(), 1, 'sl').state.closed).toEqual([]);
  });
});

describe('undoTo', () => {
  it('reopens a position closed after the instant', () => {
    const closed = resolve(buy(), [m5(1, 1.1005, 1.0995), m5(2, 1.1, 1.0989)], T0, at(2));
    const back = undoTo(closed, at(1));
    expect(back.state.closed).toEqual([]);
    expect(back.state.open).toHaveLength(1);
  });

  it('removes a position opened after the instant and keeps one opened at it', () => {
    const book = openPosition(buy(), order({ instant: at(3) }));
    expect(undoTo(book, at(2)).state.open.map(p => p.id)).toEqual([1]);
    expect(undoTo(book, at(3)).state.open.map(p => p.id)).toEqual([1, 2]);
    expect(undoTo(book, T0 - 300).state.open).toEqual([]);
  });

  it('reverts a level moved after the instant', () => {
    const moved = modifyPosition(buy(), 1, 1.1005, 1.1, null, at(2));
    expect(undoTo(moved, at(1)).state.open[0]).toMatchObject({ sl: 1.099, tp: 1.1021 });
  });

  it('removes a tie and its answer', () => {
    const answered = answerTie(resolve(buy(), [m5(1, 1.1025, 1.0985)], T0, at(1)), 1, 'tp');
    const back = undoTo(answered, T0);
    expect(back.state).toMatchObject({ ties: [], closed: [] });
    expect(back.state.open).toHaveLength(1);
  });

  it('does not bring anything back when moving forward again', () => {
    const closed = closeManually(buy(), 1, 1.1012, at(2));
    const back = undoTo(closed, at(1));
    expect(undoTo(back, at(5))).toBe(back);
    expect(back.log).toHaveLength(1);
  });
});

describe('sealBook', () => {
  it('keeps the closed trades, discards the open ones and forgets the undo history', () => {
    const closed = closeManually(openPosition(buy(), order({ tp: null })), 1, 1.1012, at(2));
    const sealed = sealBook(closed);
    expect(sealed.state.closed).toHaveLength(1);
    expect(sealed.state.open).toEqual([]);
    expect(undoTo(sealed, T0 - 300)).toBe(sealed);
    expect(openPosition(sealed, order()).state.open[0].id).toBe(3);
  });
});

describe('R', () => {
  it('follows the price for an open position, spread included', () => {
    expect(currentR(buy().state.open[0], 1.1001)).toBeCloseTo(0, 6);
    expect(currentR(sell().state.open[0], 1.1)).toBeCloseTo(-0.0909, 3);
  });

  it('adds up the closed trades', () => {
    const a = closeManually(buy(), 1, 1.1012, at(1));
    const b = closeManually(openPosition(a, order({ instant: at(1) })), 2, 1.099, at(2));
    expect(totalR(b.state.closed)).toBeCloseTo(0, 6);
  });
});
