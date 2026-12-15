import { useCallback, useMemo, useState } from 'react';
import type { Candle } from '../chart/candles';
import {
  EMPTY_BOOK, answerTie, closeManually, modifyError, modifyPosition, openPosition, resolve, sealBook, undoTo,
  type BacktestPosition, type ClosedTrade, type NewPosition, type Tie,
} from './backtestPositions';

export interface BacktestPositions {
  open: BacktestPosition[];
  closed: ClosedTrade[];
  ties: Tie[];
  openNew: (order: NewPosition) => void;
  // Why the change was rejected, or null when it was applied.
  modify: (id: number, bid: number, sl: number, tp: number | null, instant: number) => string | null;
  close: (id: number, bid: number, instant: number) => void;
  advance: (m5Candles: Candle[], from: number, to: number) => void;
  answer: (positionId: number, first: 'sl' | 'tp') => void;
  undo: (instant: number) => void;
  seal: () => void;
  reset: () => void;
}

// The positions of the backtest session: they live in memory and never reach the backend.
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
  const advance = useCallback((m5Candles: Candle[], from: number, to: number) => setBook(prev => resolve(prev, m5Candles, from, to)), []);
  const answer = useCallback((positionId: number, first: 'sl' | 'tp') => setBook(prev => answerTie(prev, positionId, first)), []);
  const undo = useCallback((instant: number) => setBook(prev => undoTo(prev, instant)), []);
  const seal = useCallback(() => setBook(prev => (prev.state.open.length === 0 && prev.log.length === 0 ? prev : sealBook(prev))), []);

  const reset = useCallback(() => setBook(EMPTY_BOOK), []);

  return useMemo(() => ({
    open: book.state.open, closed: book.state.closed, ties: book.state.ties, openNew, modify, close, advance, answer, undo, seal, reset,
  }), [book, openNew, modify, close, advance, answer, undo, seal, reset]);
}
