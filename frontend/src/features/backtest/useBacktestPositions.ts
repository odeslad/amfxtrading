import { useCallback, useMemo, useState } from 'react';
import type { Candle } from '../chart/candles';
import {
  EMPTY_BOOK, answerTie, cancelOrder, closeManually, modifyError, modifyOrder, modifyPosition, openPosition, orderError, placeOrder,
  resolve, sealBook, undoTo,
  type BacktestPosition, type Book, type ClosedTrade, type NewOrder, type NewPosition, type Tie, type TieAnswer,
} from './backtestPositions';

export interface BacktestPositions {
  // The whole session, as it is saved.
  book: Book;
  open: BacktestPosition[];
  pending: BacktestPosition[];
  closed: ClosedTrade[];
  ties: Tie[];
  openNew: (order: NewPosition) => void;
  // Why the change was rejected, or null when it was applied.
  modify: (id: number, bid: number, sl: number, tp: number | null, instant: number) => string | null;
  close: (id: number, bid: number, instant: number) => void;
  place: (order: NewOrder) => void;
  // Why the change was rejected, or null when it was applied.
  changeOrder: (id: number, bid: number, entry: number, sl: number, tp: number | null, instant: number) => string | null;
  cancel: (id: number, instant: number) => void;
  advance: (candles: Candle[], from: number, to: number, candleSec: number) => void;
  answer: (positionId: number, first: TieAnswer) => void;
  undo: (instant: number) => void;
  seal: () => void;
  reset: () => void;
  // Puts a saved session in place.
  load: (book: Book) => void;
}

// The positions of the backtest session: they live in memory; a saved session is loaded into it.
export function useBacktestPositions(): BacktestPositions {
  const [book, setBook] = useState(EMPTY_BOOK);

  const openNew = useCallback((order: NewPosition) => setBook(prev => openPosition(prev, order)), []);
  const modify = useCallback((id: number, bid: number, sl: number, tp: number | null, instant: number) => {
    const position = book.state.open.find(p => p.id === id);
    if (!position) return 'That position is no longer open.';
    const reason = modifyError(position, bid, sl, tp);
    if (reason === null) setBook(prev => modifyPosition(prev, id, bid, sl, tp, instant));
    return reason;
  }, [book]);
  const close = useCallback((id: number, bid: number, instant: number) => setBook(prev => closeManually(prev, id, bid, instant)), []);
  const advance = useCallback((candles: Candle[], from: number, to: number, candleSec: number) => setBook(prev => resolve(prev, candles, from, to, candleSec)), []);
  const place = useCallback((order: NewOrder) => setBook(prev => placeOrder(prev, order)), []);
  const changeOrder = useCallback((id: number, bid: number, entry: number, sl: number, tp: number | null, instant: number) => {
    const order = book.state.pending.find(p => p.id === id);
    if (!order) return 'That order is no longer pending.';
    const reason = orderError(order.side, entry, bid, order.spread, sl, tp);
    if (reason === null) setBook(prev => modifyOrder(prev, id, bid, entry, sl, tp, instant));
    return reason;
  }, [book]);
  const cancel = useCallback((id: number, instant: number) => setBook(prev => cancelOrder(prev, id, instant)), []);
  const answer = useCallback((positionId: number, first: TieAnswer) => setBook(prev => answerTie(prev, positionId, first)), []);
  const undo = useCallback((instant: number) => setBook(prev => undoTo(prev, instant)), []);
  const seal = useCallback(() => setBook(prev => (prev.state.open.length === 0 && prev.state.pending.length === 0 && prev.log.length === 0 ? prev : sealBook(prev))), []);

  const reset = useCallback(() => setBook(EMPTY_BOOK), []);

  const load = useCallback((saved: Book) => setBook(saved), []);

  return useMemo(() => ({
    book,
    open: book.state.open, pending: book.state.pending, closed: book.state.closed, ties: book.state.ties,
    openNew, modify, close, place, changeOrder, cancel, advance, answer, undo, seal, reset, load,
  }), [book, openNew, modify, close, place, changeOrder, cancel, advance, answer, undo, seal, reset, load]);
}
