import type { Candle } from '../chart/candles';

export type Side = 'buy' | 'sell';
export type CloseReason = 'sl' | 'tp' | 'manual';
export type OrderKind = 'limit' | 'stop';
export type TieAnswer = 'sl' | 'tp' | 'open';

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
  // Only on a pending order: how its entry is reached.
  kind?: OrderKind;
}

export interface ClosedTrade extends BacktestPosition {
  exit: number;
  exitInstant: number;
  reason: CloseReason;
  r: number;
}

// A position one candle cannot decide: it touched the SL and the TP, or it executed the order
// and touched a level. The operator says what happened, among the answers allowed.
export interface Tie {
  positionId: number;
  instant: number;
  options: TieAnswer[];
}

export interface PositionsState {
  open: BacktestPosition[];
  // Orders that wait for their entry price; `entry` is that price.
  pending: BacktestPosition[];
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

export interface NewOrder extends NewPosition {
  entry: number;
}

export const EMPTY_BOOK: Book = { state: { open: [], pending: [], closed: [], ties: [], nextId: 1 }, log: [] };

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

// A buy waits for the ask and a sell for the bid: below it a buy is a limit, above it a stop.
export const orderKind = (side: Side, entry: number, bid: number, spread: number): OrderKind =>
  (side === 'buy' ? entry < bid + spread : entry > bid) ? 'limit' : 'stop';

// Why a pending order cannot be placed (or changed) with these levels; null when it can.
export const orderError = (side: Side, entry: number, bid: number, spread: number, sl: number, tp: number | null): string | null => {
  if (!(entry > 0)) return 'An entry price is required.';
  if (entry === entryPrice(side, bid, spread)) return 'That entry is the current price: open it at market.';
  if (!(sl > 0)) return 'A stop loss is required.';
  // Where the position could leave right after entering.
  const exit = side === 'buy' ? entry - spread : entry + spread;
  if (side === 'buy') {
    if (sl >= exit) return 'The stop loss of a buy must be below its entry.';
    if (tp !== null && tp <= entry) return 'The take profit of a buy must be above its entry.';
  } else {
    if (sl <= exit) return 'The stop loss of a sell must be above its entry plus the spread.';
    if (tp !== null && tp >= entry) return 'The take profit of a sell must be below its entry.';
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

export const placeOrder = (book: Book, order: NewOrder): Book => {
  if (orderError(order.side, order.entry, order.bid, order.spread, order.sl, order.tp) !== null) return book;
  const pending: BacktestPosition = {
    id: book.state.nextId,
    broker: order.broker,
    symbol: order.symbol,
    side: order.side,
    openInstant: order.instant,
    entry: order.entry,
    initialSl: order.sl,
    sl: order.sl,
    tp: order.tp,
    spread: order.spread,
    kind: orderKind(order.side, order.entry, order.bid, order.spread),
  };
  return logged(book, order.instant, { ...book.state, pending: [...book.state.pending, pending], nextId: pending.id + 1 });
};

export const modifyOrder = (book: Book, id: number, bid: number, entry: number, sl: number, tp: number | null, instant: number): Book => {
  const order = book.state.pending.find(p => p.id === id);
  if (!order || orderError(order.side, entry, bid, order.spread, sl, tp) !== null) return book;
  if (order.entry === entry && order.sl === sl && order.tp === tp) return book;
  const changed = { ...order, entry, sl, initialSl: sl, tp, kind: orderKind(order.side, entry, bid, order.spread) };
  return logged(book, instant, { ...book.state, pending: book.state.pending.map(p => (p.id === id ? changed : p)) });
};

// A cancelled order leaves no row.
export const cancelOrder = (book: Book, id: number, instant: number): Book => {
  if (!book.state.pending.some(p => p.id === id)) return book;
  return logged(book, instant, { ...book.state, pending: book.state.pending.filter(p => p.id !== id) });
};

const executes = (order: BacktestPosition, candle: Candle): boolean => {
  // A buy enters at the ask: the bid candle is compared with the spread added.
  const shift = order.side === 'buy' ? order.spread : 0;
  const limit = order.kind !== 'stop';
  return (order.side === 'buy') === limit ? candle.low + shift <= order.entry : candle.high + shift >= order.entry;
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

// Moves the orders and the open positions through the candles of the deciding timeframe that closed after `from` and
// up to `to`: an order whose entry is reached becomes a position; a level touched closes its
// position at that level; what one candle cannot decide is left as a tie.
export const resolve = (book: Book, candles: Candle[], from: number, to: number, candleSec: number): Book => {
  let next = book;
  for (const candle of candles) {
    const close = candle.time + candleSec;
    if (close <= from || close > to) continue;
    for (const order of next.state.pending) {
      if (order.openInstant >= close || !executes(order, candle)) continue;
      const position: BacktestPosition = {
        id: order.id, broker: order.broker, symbol: order.symbol, side: order.side, openInstant: close,
        entry: order.entry, initialSl: order.sl, sl: order.sl, tp: order.tp, spread: order.spread,
      };
      next = logged(next, close, {
        ...next.state,
        pending: next.state.pending.filter(p => p.id !== order.id),
        open: [...next.state.open, position],
      });
      // The same candle may have reached a level before or after the entry: the operator knows.
      const hit = touches(position, candle);
      const options: TieAnswer[] = [...(hit.sl ? ['sl' as const] : []), ...(hit.tp ? ['tp' as const] : []), 'open'];
      if (options.length > 1) {
        next = logged(next, close, { ...next.state, ties: [...next.state.ties, { positionId: position.id, instant: close, options }] });
      }
    }
    for (const position of next.state.open) {
      if (next.state.ties.some(t => t.positionId === position.id)) continue;
      if (position.openInstant >= close) continue;
      const hit = touches(position, candle);
      if (hit.sl && hit.tp && position.tp !== null) {
        next = logged(next, close, { ...next.state, ties: [...next.state.ties, { positionId: position.id, instant: close, options: ['sl', 'tp'] }] });
      } else if (hit.sl) {
        next = logged(next, close, closeIn(next.state, position.id, position.sl, close, 'sl'));
      } else if (hit.tp && position.tp !== null) {
        next = logged(next, close, closeIn(next.state, position.id, position.tp, close, 'tp'));
      }
    }
  }
  return next;
};

export const answerTie = (book: Book, positionId: number, first: TieAnswer): Book => {
  const tie = book.state.ties.find(t => t.positionId === positionId);
  const position = book.state.open.find(p => p.id === positionId);
  if (!tie || !position || !tie.options.includes(first)) return book;
  if (first === 'open') {
    return logged(book, tie.instant, { ...book.state, ties: book.state.ties.filter(t => t.positionId !== positionId) });
  }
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
export const sealBook = (book: Book): Book => ({ state: { ...book.state, open: [], pending: [], ties: [] }, log: [] });
