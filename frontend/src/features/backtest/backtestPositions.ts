import type { Candle } from '../chart/candles';

export type Side = 'buy' | 'sell';
export type CloseReason = 'sl' | 'tp' | 'manual';

export interface BacktestPosition {
  id: number;
  broker: string;
  symbol: string;
  side: Side;
  openInstant: number;
  entry: number;
  // The R is always measured against the SL the position was opened with.
  initialSl: number;
  sl: number;
  tp: number | null;
  spread: number;
}

export interface ClosedTrade extends BacktestPosition {
  exit: number;
  exitInstant: number;
  reason: CloseReason;
  r: number;
}

// A position whose SL and TP were touched by the same M5 candle: the operator says which came first.
export interface Tie {
  positionId: number;
  instant: number;
}

export interface PositionsState {
  open: BacktestPosition[];
  closed: ClosedTrade[];
  ties: Tie[];
  nextId: number;
}

interface LogEntry {
  instant: number;
  before: PositionsState;
}

export interface Book {
  state: PositionsState;
  log: LogEntry[];
}

export interface NewPosition {
  broker: string;
  symbol: string;
  side: Side;
  bid: number;
  spread: number;
  sl: number;
  tp: number | null;
  instant: number;
}

const M5_SEC = 300;

export const EMPTY_BOOK: Book = { state: { open: [], closed: [], ties: [], nextId: 1 }, log: [] };

// A buy enters at the ask and leaves at the bid; a sell enters at the bid and leaves at the ask.
export const entryPrice = (side: Side, bid: number, spread: number): number => (side === 'buy' ? bid + spread : bid);
export const exitPrice = (side: Side, bid: number, spread: number): number => (side === 'buy' ? bid : bid + spread);

export const rAt = (position: BacktestPosition, exit: number): number => {
  const risk = Math.abs(position.entry - position.initialSl);
  if (risk === 0) return 0;
  const gain = position.side === 'buy' ? exit - position.entry : position.entry - exit;
  return gain / risk;
};

export const currentR = (position: BacktestPosition, bid: number): number =>
  rAt(position, exitPrice(position.side, bid, position.spread));

export const totalR = (closed: ClosedTrade[]): number => closed.reduce((sum, trade) => sum + trade.r, 0);

// Why a new position cannot be opened with these levels; null when it can.
export const openError = (side: Side, bid: number, spread: number, sl: number, tp: number | null): string | null => {
  const entry = entryPrice(side, bid, spread);
  const exit = exitPrice(side, bid, spread);
  if (!(sl > 0)) return 'A stop loss is required.';
  if (side === 'buy') {
    if (sl >= exit) return 'The stop loss of a buy must be below the current price.';
    if (tp !== null && tp <= entry) return 'The take profit of a buy must be above the entry.';
  } else {
    if (sl <= exit) return 'The stop loss of a sell must be above the current price plus the spread.';
    if (tp !== null && tp >= entry) return 'The take profit of a sell must be below the entry.';
  }
  return null;
};

// Why the levels of an open position cannot change to these: one that would close it at once.
export const modifyError = (position: BacktestPosition, bid: number, sl: number, tp: number | null): string | null => {
  const exit = exitPrice(position.side, bid, position.spread);
  if (!(sl > 0)) return 'A stop loss is required.';
  if (position.side === 'buy') {
    if (sl >= exit) return 'That stop loss would close the buy at once.';
    if (tp !== null && tp <= exit) return 'That take profit would close the buy at once.';
  } else {
    if (sl <= exit) return 'That stop loss would close the sell at once.';
    if (tp !== null && tp >= exit) return 'That take profit would close the sell at once.';
  }
  return null;
};

const logged = (book: Book, instant: number, state: PositionsState): Book => ({
  state,
  log: [...book.log, { instant, before: book.state }],
});

const closeIn = (state: PositionsState, id: number, exit: number, exitInstant: number, reason: CloseReason): PositionsState => {
  const position = state.open.find(p => p.id === id);
  if (!position) return state;
  return {
    ...state,
    open: state.open.filter(p => p.id !== id),
    ties: state.ties.filter(t => t.positionId !== id),
    closed: [...state.closed, { ...position, exit, exitInstant, reason, r: rAt(position, exit) }],
  };
};

export const openPosition = (book: Book, order: NewPosition): Book => {
  if (openError(order.side, order.bid, order.spread, order.sl, order.tp) !== null) return book;
  const position: BacktestPosition = {
    id: book.state.nextId,
    broker: order.broker,
    symbol: order.symbol,
    side: order.side,
    openInstant: order.instant,
    entry: entryPrice(order.side, order.bid, order.spread),
    initialSl: order.sl,
    sl: order.sl,
    tp: order.tp,
    spread: order.spread,
  };
  return logged(book, order.instant, { ...book.state, open: [...book.state.open, position], nextId: position.id + 1 });
};

export const modifyPosition = (book: Book, id: number, bid: number, sl: number, tp: number | null, instant: number): Book => {
  const position = book.state.open.find(p => p.id === id);
  if (!position || modifyError(position, bid, sl, tp) !== null) return book;
  if (position.sl === sl && position.tp === tp) return book;
  return logged(book, instant, { ...book.state, open: book.state.open.map(p => (p.id === id ? { ...p, sl, tp } : p)) });
};

export const closeManually = (book: Book, id: number, bid: number, instant: number): Book => {
  const position = book.state.open.find(p => p.id === id);
  if (!position) return book;
  return logged(book, instant, closeIn(book.state, id, exitPrice(position.side, bid, position.spread), instant, 'manual'));
};

const touches = (position: BacktestPosition, candle: Candle): { sl: boolean; tp: boolean } => {
  // The candles are bids: a sell leaves at the ask, so its levels are compared with the spread added.
  const shift = position.side === 'buy' ? 0 : position.spread;
  const high = candle.high + shift;
  const low = candle.low + shift;
  return position.side === 'buy'
    ? { sl: low <= position.sl, tp: position.tp !== null && high >= position.tp }
    : { sl: high >= position.sl, tp: position.tp !== null && low <= position.tp };
};

// Moves the open positions through the M5 candles that closed after `from` and up to `to`:
// a level touched closes its position at that level; SL and TP in the same candle leave a tie.
export const resolve = (book: Book, m5Candles: Candle[], from: number, to: number): Book => {
  let next = book;
  for (const candle of m5Candles) {
    const close = candle.time + M5_SEC;
    if (close <= from || close > to) continue;
    for (const position of next.state.open) {
      if (next.state.ties.some(t => t.positionId === position.id)) continue;
      if (position.openInstant >= close) continue;
      const hit = touches(position, candle);
      if (hit.sl && hit.tp && position.tp !== null) {
        next = logged(next, close, { ...next.state, ties: [...next.state.ties, { positionId: position.id, instant: close }] });
      } else if (hit.sl) {
        next = logged(next, close, closeIn(next.state, position.id, position.sl, close, 'sl'));
      } else if (hit.tp && position.tp !== null) {
        next = logged(next, close, closeIn(next.state, position.id, position.tp, close, 'tp'));
      }
    }
  }
  return next;
};

export const answerTie = (book: Book, positionId: number, first: 'sl' | 'tp'): Book => {
  const tie = book.state.ties.find(t => t.positionId === positionId);
  const position = book.state.open.find(p => p.id === positionId);
  if (!tie || !position) return book;
  const exit = first === 'sl' ? position.sl : position.tp ?? position.sl;
  return logged(book, tie.instant, closeIn(book.state, positionId, exit, tie.instant, first));
};

// Going back: everything that happened after the instant is undone.
export const undoTo = (book: Book, instant: number): Book => {
  const index = book.log.findIndex(entry => entry.instant > instant);
  if (index < 0) return book;
  return { state: book.log[index].before, log: book.log.slice(0, index) };
};

// Another date or pair: what happened so far stays, and can no longer be undone.
export const sealBook = (book: Book): Book => ({ state: { ...book.state, open: [], ties: [] }, log: [] });
