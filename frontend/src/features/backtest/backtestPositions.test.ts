import { describe, expect, it } from 'vitest';
import type { Candle } from '../chart/candles';
import {
  EMPTY_BOOK, answerTie, cancelOrder, closeManually, currentR, modifyError, modifyOrder, modifyPosition, openError, openPosition,
  orderError, orderKind, placeOrder, resolve, sealBook, totalR, undoTo, type Book, type NewOrder, type NewPosition,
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
    const book = resolve(buy(), [m5(1, 1.1005, 1.0995), m5(2, 1.1, 1.0989)], T0, at(2), 300);
    expect(book.state.open).toEqual([]);
    expect(book.state.closed[0]).toMatchObject({ exit: 1.099, exitInstant: at(2), reason: 'sl' });
    expect(book.state.closed[0].r).toBeCloseTo(-1, 6);
  });

  it('closes a buy at its TP when the high reaches it', () => {
    const trade = resolve(buy(), [m5(1, 1.1021, 1.0995)], T0, at(1), 300).state.closed[0];
    expect(trade).toMatchObject({ exit: 1.1021, reason: 'tp' });
    expect(trade.r).toBeCloseTo(1.8182, 3);
  });

  it('checks a sell with the spread added to the high and the low', () => {
    // High 1.1010 + spread reaches the SL at 1.1011.
    expect(resolve(sell(), [m5(1, 1.101, 1.0995)], T0, at(1), 300).state.closed[0]).toMatchObject({ exit: 1.1011, reason: 'sl' });
    // Low 1.0980 + spread stays above the TP at 1.0980.
    expect(resolve(sell(), [m5(1, 1.1005, 1.098)], T0, at(1), 300).state.open).toHaveLength(1);
    expect(resolve(sell(), [m5(1, 1.1005, 1.0979)], T0, at(1), 300).state.closed[0]).toMatchObject({ exit: 1.098, reason: 'tp' });
  });

  it('walks the candles in order: what is touched first wins', () => {
    const candles = [m5(1, 1.1005, 1.0995), m5(2, 1.1022, 1.1), m5(3, 1.1, 1.098)];
    expect(resolve(buy(), candles, T0, at(3), 300).state.closed[0]).toMatchObject({ reason: 'tp', exitInstant: at(2) });
  });

  it('only looks at the candles that closed after the start and up to the end', () => {
    const candles = [m5(0, 1.2, 1), m5(1, 1.1005, 1.0995), m5(2, 1.2, 1)];
    expect(resolve(buy(), candles, T0, at(1), 300).state.open).toHaveLength(1);
  });

  it('uses the level the position has at that moment, not the initial one', () => {
    const moved = modifyPosition(buy(), 1, 1.1005, 1.1002, 1.1021, at(1));
    const trade = resolve(moved, [m5(2, 1.1006, 1.1001)], at(1), at(2), 300).state.closed[0];
    expect(trade).toMatchObject({ exit: 1.1002, reason: 'sl' });
    // Entry 1.1001, exit 1.1002, risk 0.0011 against the initial SL.
    expect(trade.r).toBeCloseTo(0.0909, 3);
  });

  it('leaves a tie when one candle touches the SL and the TP, and goes on with the others', () => {
    const two = openPosition(buy(), order({ sl: 1.09, tp: null }));
    const book = resolve(two, [m5(1, 1.1025, 1.0985), m5(2, 1.1, 1.0895)], T0, at(2), 300);
    expect(book.state.ties).toEqual([{ positionId: 1, instant: at(1), options: ['sl', 'tp'] }]);
    expect(book.state.open.map(p => p.id)).toEqual([1]);
    expect(book.state.closed[0]).toMatchObject({ id: 2, reason: 'sl', exitInstant: at(2) });
  });

  it('does not check again a position that waits for its tie', () => {
    const book = resolve(buy(), [m5(1, 1.1025, 1.0985), m5(2, 1.1, 1.09)], T0, at(2), 300);
    expect(book.state.open).toHaveLength(1);
    expect(book.state.ties).toHaveLength(1);
  });
});

describe('answerTie', () => {
  const tied = resolve(buy(), [m5(1, 1.1025, 1.0985)], T0, at(1), 300);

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
    const closed = resolve(buy(), [m5(1, 1.1005, 1.0995), m5(2, 1.1, 1.0989)], T0, at(2), 300);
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
    const answered = answerTie(resolve(buy(), [m5(1, 1.1025, 1.0985)], T0, at(1), 300), 1, 'tp');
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

// Price 1.1000 (bid), spread 1 pip: the ask is 1.1001.
const pending = (over: Partial<NewOrder> = {}): NewOrder => ({ ...order(), entry: 1.099, sl: 1.098, tp: 1.101, ...over });
const placed = (over: Partial<NewOrder> = {}): Book => placeOrder(EMPTY_BOOK, pending(over));

describe('orderKind', () => {
  it('is a limit when the entry is better than the market and a stop when it is worse', () => {
    expect(orderKind('buy', 1.099, 1.1, SPREAD)).toBe('limit');
    expect(orderKind('buy', 1.102, 1.1, SPREAD)).toBe('stop');
    expect(orderKind('sell', 1.102, 1.1, SPREAD)).toBe('limit');
    expect(orderKind('sell', 1.099, 1.1, SPREAD)).toBe('stop');
  });
});

describe('orderError', () => {
  it('checks the SL and the TP against the entry, not against the current price', () => {
    expect(orderError('buy', 1.099, 1.1, SPREAD, 1.098, 1.101)).toBeNull();
    expect(orderError('buy', 1.099, 1.1, SPREAD, 1.0995, null)).toMatch(/stop loss/);
    expect(orderError('buy', 1.099, 1.1, SPREAD, 1.098, 1.0985)).toMatch(/take profit/);
    expect(orderError('sell', 1.102, 1.1, SPREAD, 1.103, 1.1)).toBeNull();
    expect(orderError('sell', 1.102, 1.1, SPREAD, 1.10205, null)).toMatch(/stop loss/);
    expect(orderError('sell', 1.102, 1.1, SPREAD, 1.103, 1.1025)).toMatch(/take profit/);
  });

  it('asks for an entry and an SL, and rejects the current price as entry', () => {
    expect(orderError('buy', 0, 1.1, SPREAD, 1.098, null)).toMatch(/entry/);
    expect(orderError('buy', 1.099, 1.1, SPREAD, 0, null)).toMatch(/required/);
    expect(orderError('buy', 1.1 + SPREAD, 1.1, SPREAD, 1.098, null)).toMatch(/market/);
    expect(orderError('sell', 1.1, 1.1, SPREAD, 1.102, null)).toMatch(/market/);
  });
});

describe('pending orders', () => {
  it('waits apart from the open positions, with its kind and the spread of the moment', () => {
    const book = placed();
    expect(book.state.open).toEqual([]);
    expect(book.state.pending[0]).toMatchObject({ id: 1, entry: 1.099, sl: 1.098, tp: 1.101, kind: 'limit', spread: SPREAD });
    expect(placeOrder(EMPTY_BOOK, pending({ sl: 1.0995 }))).toBe(EMPTY_BOOK);
  });

  it('executes a buy limit when the price plus the spread comes down to its entry', () => {
    // Low 1.0990 + spread stays above 1.0990.
    expect(resolve(placed(), [m5(1, 1.1, 1.099)], T0, at(1), 300).state.pending).toHaveLength(1);
    const book = resolve(placed(), [m5(1, 1.1, 1.0989)], T0, at(1), 300);
    expect(book.state.pending).toEqual([]);
    expect(book.state.open[0]).toMatchObject({ id: 1, entry: 1.099, openInstant: at(1), initialSl: 1.098 });
    expect(book.state.open[0].kind).toBeUndefined();
  });

  it('executes a buy stop when the price plus the spread goes up to its entry', () => {
    const stop = placed({ entry: 1.102, sl: 1.101, tp: 1.104 });
    expect(stop.state.pending[0].kind).toBe('stop');
    expect(resolve(stop, [m5(1, 1.1018, 1.1)], T0, at(1), 300).state.pending).toHaveLength(1);
    expect(resolve(stop, [m5(1, 1.1019, 1.1)], T0, at(1), 300).state.open).toHaveLength(1);
  });

  it('executes a sell limit when the price goes up to its entry and a sell stop when it comes down', () => {
    const limit = placed({ side: 'sell', entry: 1.102, sl: 1.103, tp: 1.1 });
    expect(resolve(limit, [m5(1, 1.1019, 1.1)], T0, at(1), 300).state.pending).toHaveLength(1);
    expect(resolve(limit, [m5(1, 1.102, 1.1005)], T0, at(1), 300).state.open[0]).toMatchObject({ entry: 1.102 });
    const stop = placed({ side: 'sell', entry: 1.099, sl: 1.1, tp: 1.097 });
    expect(stop.state.pending[0].kind).toBe('stop');
    expect(resolve(stop, [m5(1, 1.0998, 1.0991)], T0, at(1), 300).state.pending).toHaveLength(1);
    expect(resolve(stop, [m5(1, 1.0998, 1.099)], T0, at(1), 300).state.open).toHaveLength(1);
  });

  it('checks the levels of an executed order from the next candle on', () => {
    const book = resolve(placed(), [m5(1, 1.1, 1.0985), m5(2, 1.099, 1.0979)], T0, at(2), 300);
    expect(book.state.closed[0]).toMatchObject({ reason: 'sl', exit: 1.098, exitInstant: at(2) });
    expect(book.state.closed[0].r).toBeCloseTo(-1, 6);
  });

  it('does not look at candles that closed before the order was placed', () => {
    const late = placed({ instant: at(1) });
    expect(resolve(late, [m5(1, 1.1, 1.0985)], T0, at(1), 300).state.pending).toHaveLength(1);
  });

  it('asks when the candle that executes also touches a level', () => {
    const book = resolve(placed(), [m5(1, 1.1, 1.0975), m5(2, 1.0985, 1.0979)], T0, at(2), 300);
    expect(book.state.ties).toEqual([{ positionId: 1, instant: at(1), options: ['sl', 'open'] }]);
    // The position waits: the next candle does not close it.
    expect(book.state.open).toHaveLength(1);
    expect(answerTie(book, 1, 'sl').state.closed[0]).toMatchObject({ reason: 'sl', exitInstant: at(1) });
    const stillOpen = answerTie(book, 1, 'open');
    expect(stillOpen.state).toMatchObject({ ties: [], closed: [] });
    expect(stillOpen.state.open).toHaveLength(1);
    expect(answerTie(book, 1, 'tp')).toBe(book);
  });

  it('changes entry, SL and TP while it waits, and measures the R against the SL it executes with', () => {
    const moved = modifyOrder(placed(), 1, 1.1, 1.0985, 1.098, 1.1, at(1));
    expect(moved.state.pending[0]).toMatchObject({ entry: 1.0985, sl: 1.098, initialSl: 1.098 });
    expect(modifyOrder(placed(), 1, 1.1, 1.099, 1.0995, null, at(1)).state.pending[0].sl).toBe(1.098);
    const closed = resolve(moved, [m5(2, 1.0995, 1.0983), m5(3, 1.1001, 1.0985)], at(1), at(3), 300).state.closed[0];
    expect(closed).toMatchObject({ reason: 'tp', exit: 1.1 });
    expect(closed.r).toBeCloseTo(3, 6);
  });

  it('turns a limit into a stop when its entry is moved to the other side of the price', () => {
    expect(modifyOrder(placed(), 1, 1.1, 1.102, 1.101, null, at(1)).state.pending[0].kind).toBe('stop');
  });

  it('cancels without leaving a row', () => {
    const book = cancelOrder(placed(), 1, at(1));
    expect(book.state).toMatchObject({ pending: [], open: [], closed: [] });
    expect(cancelOrder(book, 1, at(2))).toBe(book);
  });

  it('undoes a placement, a change, a cancellation and an execution', () => {
    expect(undoTo(placed(), T0 - 300).state.pending).toEqual([]);
    expect(undoTo(modifyOrder(placed(), 1, 1.1, 1.0985, 1.098, null, at(2)), at(1)).state.pending[0].entry).toBe(1.099);
    expect(undoTo(cancelOrder(placed(), 1, at(2)), at(1)).state.pending).toHaveLength(1);
    const executed = resolve(placed(), [m5(1, 1.1, 1.0985)], T0, at(1), 300);
    const back = undoTo(executed, T0);
    expect(back.state.open).toEqual([]);
    expect(back.state.pending).toHaveLength(1);
  });

  it('is discarded with the open positions when the notebook is sealed', () => {
    expect(sealBook(placed()).state.pending).toEqual([]);
  });
});
