import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { apiFetch, errorMessage } from '../../lib/api';
import { useLocalStorage } from '../../lib/useLocalStorage';
import { Button, ConfirmDialog } from '../../shared/ui';
import { useMaTemplates } from '../../lib/useMaTemplates';
import { isBrokerVisible, isSymbolVisible, useVisibility } from '../../lib/visibility';
import { DISPLAY_TIME_SHIFT_SEC, TF_SECONDS } from '../chart/candles';
import type { PersistedDrawing, TrendlineAppearance } from '../chart/DrawingTools';
import { IndicatorsPanel } from '../chart/IndicatorsPanel';
import type { PositionLine } from '../chart/LightweightChart';
import { useChartSymbols } from '../chart/useChartSymbols';
import { BACKTEST_PROVIDER } from './provider';
import { pipSize, pricePrecision, type Position } from '../journal/utils/position';
import { currentR, entryPrice, exitPrice, orderKind, rAt, totalR, type BacktestPosition, type Side } from './backtestPositions';
import { BacktestPositionForm } from './BacktestPositionForm';
import { BacktestTieDialog, type TieChoice } from './BacktestTieDialog';
import { DRAFT_ID, fmtR, instantText, parseSl, parseTp, sideLabel, toChartPosition, type PositionFormState } from './positionForm';
import { useBacktestPositions } from './useBacktestPositions';
import { buildSessionData, readSessionData } from './backtestSessions';
import { BacktestSessionsPanel, type SessionSummary } from './BacktestSessionsPanel';
import { BacktestSaveDialog } from './BacktestSaveDialog';
import { useBacktestSession, type SessionPayload } from './useBacktestSession';
import { BacktestBar, type TpRatio } from './BacktestBar';
import { BacktestChart } from './BacktestChart';
import { BacktestNotebook } from './BacktestNotebook';
import { STEP_TIMEFRAMES, displayDate, instantForDate, nextInstant, previousInstant, randomDate, steppable, type StepTimeframe } from './replayCandles';
import { fetchCandles, useReplayCandles } from './useReplayCandles';
import styles from './BacktestPage.module.css';

interface BacktestSetup {
  broker: string;
  symbol: string;
  startTime: string;
  step: StepTimeframe;
  timeframe: string;
  split: boolean;
  rightTimeframe: string;
  ratio: number;
  notebookWidth: number;
  slPips: string;
  tpRatio: TpRatio;
}

interface Session {
  id: number;
  instant: number;
}

const DEFAULT_SETUP: BacktestSetup = {
  broker: '', symbol: '', startTime: '09:00', step: 'M5', timeframe: 'M5', split: false, rightTimeframe: 'H1', ratio: 0.5, notebookWidth: 360, slPips: '10', tpRatio: '1',
};
const DIVIDER_WIDTH = 6;
const RATIO_MIN = 0.25;
const RATIO_MAX = 0.75;
const RANDOM_ATTEMPTS = 6;
const NO_DRAWINGS: PersistedDrawing[] = [];
const DEFAULT_TRENDLINE: TrendlineAppearance = { color: '#8c8c8c', style: 'dashed', width: 1 };
const DECIDING_MARGIN = 300;
const STEPS_AHEAD = 4;
// The SL of a new position when the bar gives no distance.
const FALLBACK_SL_PIPS = 10;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (value: number): string => String(value).padStart(2, '0');

const dayLabel = (d: Date): string => `${DAYS[d.getUTCDay()]} ${pad(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

const instantLabelOf = (instant: number): string => {
  const d = new Date((instant - DISPLAY_TIME_SHIFT_SEC) * 1000);
  return `${dayLabel(d)} · ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};

const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName));

// The step candles that decide the instant of a date: the ones ending at the start time or later.
const candlesFromStart = (broker: string, symbol: string, step: StepTimeframe, date: string, startTime: string) => {
  const target = Date.parse(`${date}T${startTime}:00Z`) / 1000 + DISPLAY_TIME_SHIFT_SEC;
  return fetchCandles(broker, symbol, step, `limit=5&after=${target - TF_SECONDS[step] - 1}`);
};

export function BacktestPage() {
  const [storedSetup, setSetup] = useLocalStorage<BacktestSetup>('backtest.setup', DEFAULT_SETUP);
  // A setup stored before a field existed takes that field from the defaults.
  const setup = useMemo(() => ({ ...DEFAULT_SETUP, ...storedSetup }), [storedSetup]);
  const visibility = useVisibility();
  const maTemplates = useMaTemplates();

  const [allBrokers, setAllBrokers] = useState<string[]>([]);
  useEffect(() => {
    const ac = new AbortController();
    apiFetch<{ broker: string }[]>('/balances', { signal: ac.signal })
      .then(data => setAllBrokers(data.map(b => b.broker)))
      .catch(() => {});
    return () => ac.abort();
  }, []);
  // The data provider comes last, and only once it has candles.
  const providerSymbols = useChartSymbols(BACKTEST_PROVIDER);
  const brokers = useMemo(
    () => [...allBrokers.filter(b => isBrokerVisible(visibility, b)), ...(providerSymbols.length > 0 ? [BACKTEST_PROVIDER] : [])],
    [allBrokers, visibility, providerSymbols],
  );
  const broker = brokers.includes(setup.broker) ? setup.broker : brokers[0] ?? '';
  const allSymbols = useChartSymbols(broker);
  const symbols = useMemo(() => allSymbols.filter(s => isSymbolVisible(visibility, broker, s)), [allSymbols, visibility, broker]);
  const symbol = symbols.includes(setup.symbol) ? setup.symbol : symbols.includes('EURUSD') ? 'EURUSD' : symbols[0] ?? '';

  const [date, setDate] = useState('');
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const requestRef = useRef(0);
  const sessionIdRef = useRef(0);
  const positions = useBacktestPositions();
  const { undo: undoPositions, seal: sealPositions } = positions;

  // Drawings of the session, by pair and timeframe: in memory only, apart from the ones of Charts.
  const drawingsRef = useRef(new Map<string, PersistedDrawing[]>());
  const loadDrawings = useCallback((key: string) => drawingsRef.current.get(key) ?? NO_DRAWINGS, []);
  // The charts read the drawings from the ref; this copy is what a saved session keeps.
  const [drawings, setDrawings] = useState<ReadonlyMap<string, PersistedDrawing[]>>(() => new Map());
  const saveDrawings = useCallback((key: string, items: PersistedDrawing[]) => {
    if (drawingsRef.current.get(key) === items) return;
    drawingsRef.current.set(key, items);
    setDrawings(new Map(drawingsRef.current));
  }, []);
  const [trendlineAppearance, setTrendlineAppearance] = useState(DEFAULT_TRENDLINE);
  useEffect(() => {
    const ac = new AbortController();
    apiFetch<{ display?: { trendlineColor?: string; trendlineStyle?: TrendlineAppearance['style']; trendlineWidth?: TrendlineAppearance['width'] } }>('/settings', { signal: ac.signal })
      .then(({ display }) => setTrendlineAppearance(prev => ({
        color: display?.trendlineColor ?? prev.color,
        style: display?.trendlineStyle ?? prev.style,
        width: display?.trendlineWidth ?? prev.width,
      })))
      .catch(() => {});
    return () => ac.abort();
  }, []);

  const [indicatorsTimeframe, setIndicatorsTimeframe] = useState<string | null>(null);
  const openIndicators = useCallback((timeframe: string) => setIndicatorsTimeframe(timeframe), []);
  const closeIndicators = useCallback(() => setIndicatorsTimeframe(null), []);

  // The smallest chart shown rules the session: no step below it, and its candles price and
  // decide the positions and the orders.
  const baseTimeframe = setup.split && TF_SECONDS[setup.rightTimeframe] < TF_SECONDS[setup.timeframe] ? setup.rightTimeframe : setup.timeframe;
  const baseSec = TF_SECONDS[baseTimeframe];
  const step: StepTimeframe = TF_SECONDS[setup.step] >= baseSec ? setup.step : STEP_TIMEFRAMES.find(tf => tf === baseTimeframe) ?? setup.step;

  const instant = session?.instant ?? null;
  const stepStored = useReplayCandles(broker, symbol, step, session?.id ?? 0, instant);
  const stepCandles = useMemo(() => steppable(stepStored.candles, step), [stepStored.candles, step]);

  // A larger step can leave the instant inside one of its candles: it goes back to that
  // candle's start, so nothing later is shown.
  if (session && stepStored.loaded && stepCandles.length > 0) {
    const stepSec = TF_SECONDS[step];
    const aligned = stepCandles.some(c => c.time + stepSec === session.instant);
    const before = aligned ? null : previousInstant(stepCandles, step, session.instant);
    if (before !== null) {
      setSession({ ...session, instant: before });
      undoPositions(before);
    }
  }

  const [form, setForm] = useState<PositionFormState | null>(null);
  const [positionError, setPositionError] = useState<string | null>(null);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [resetAsked, setResetAsked] = useState(false);
  // What waits for the operator to accept losing the open positions.
  const [discardThen, setDiscardThen] = useState<(() => void) | null>(null);

  // Positions are resolved on the candles of the smallest chart, and priced at the close of the
  // one ending at the instant. Kept a few steps ahead, so a long step does not wait for the network.
  const deciding = useReplayCandles(broker, symbol, baseTimeframe, session?.id ?? 0, instant, Math.max(DECIDING_MARGIN, (TF_SECONDS[step] / baseSec) * STEPS_AHEAD));
  const bid = useMemo(() => {
    if (instant === null || !deciding.loaded) return null;
    for (let i = deciding.candles.length - 1; i >= 0; i--) {
      const end = deciding.candles[i].time + baseSec;
      if (end === instant) return deciding.candles[i].close;
      if (end < instant) break;
    }
    return null;
  }, [deciding.candles, deciding.loaded, instant, baseSec]);

  const [spreads, setSpreads] = useLocalStorage<Record<string, string>>('backtest.spreads', {});
  const pairKey = `${broker}|${symbol}`;
  const spreadText = spreads[pairKey] ?? '';
  const spread = Math.max(0, Number.parseFloat(spreadText) || 0) * pipSize(symbol);
  useEffect(() => {
    if (!broker || !symbol) return;
    const ac = new AbortController();
    apiFetch<{ spread: number | null }>(`/symbols/spread?broker=${encodeURIComponent(broker)}&symbol=${encodeURIComponent(symbol)}`, { signal: ac.signal })
      .then(data => {
        if (data.spread === null) return;
        const pips = (data.spread / pipSize(symbol)).toFixed(1);
        setSpreads(prev => ({ ...prev, [`${broker}|${symbol}`]: pips }));
      })
      .catch(() => {});
    return () => ac.abort();
  }, [broker, symbol, setSpreads]);

  const next = instant === null || !stepStored.loaded ? null : nextInstant(stepCandles, step, instant);
  const previous = instant === null || !stepStored.loaded ? null : previousInstant(stepCandles, step, instant);

  const tied = positions.ties.length > 0;
  const lastDecidingEnd = deciding.candles.length > 0 ? deciding.candles[deciding.candles.length - 1].time + baseSec : 0;
  // With open positions the step waits for the candles that decide them.
  const waitingCount = positions.open.length + positions.pending.length;
  const decidingReady = waitingCount === 0 || (deciding.loaded && (!deciding.hasNewer || (next !== null && lastDecidingEnd >= next)));
  const canForward = next !== null && !tied && decidingReady;
  const canBack = previous !== null && !tied;

  const { advance } = positions;
  const forward = useCallback(() => {
    if (!canForward || next === null || instant === null) return;
    advance(deciding.candles, instant, next, baseSec);
    setPositionError(null);
    setSession(prev => (prev ? { ...prev, instant: next } : prev));
  }, [canForward, next, instant, advance, deciding.candles, baseSec]);
  const back = useCallback(() => {
    if (!canBack || previous === null) return;
    undoPositions(previous);
    setPositionError(null);
    setSession(prev => (prev ? { ...prev, instant: previous } : prev));
  }, [canBack, previous, undoPositions]);

  const moveRef = useRef({ forward, back });
  useEffect(() => { moveRef.current = { forward, back }; }, [forward, back]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isTyping(e.target)) return;
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); moveRef.current.forward(); }
      if (e.key === 'ArrowLeft' || e.key === 'Backspace') { e.preventDefault(); moveRef.current.back(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const startSession = useCallback((at: number) => {
    sessionIdRef.current += 1;
    setSession({ id: sessionIdRef.current, instant: at });
    setError(null);
    sealPositions();
    setForm(null);
    setPositionError(null);
  }, [sealPositions]);

  const loadDate = useCallback(async (nextDate: string, pair: { broker: string; symbol: string }, step: StepTimeframe, startTime: string) => {
    setDate(nextDate);
    if (!nextDate || !pair.broker || !pair.symbol) return;
    const request = ++requestRef.current;
    setBusy(true);
    try {
      const candles = steppable(await candlesFromStart(pair.broker, pair.symbol, step, nextDate, startTime), step);
      if (request !== requestRef.current) return;
      const at = instantForDate(nextDate, startTime, candles, step);
      if (at === null) setError(`No ${pair.symbol} candles on ${dayLabel(new Date(`${nextDate}T00:00:00Z`))} from ${startTime}. Pick another date.`);
      else startSession(at);
    } catch {
      if (request === requestRef.current) setError('The candles could not be loaded. Try again.');
    } finally {
      if (request === requestRef.current) setBusy(false);
    }
  }, [startSession]);

  const loadRandom = useCallback(async () => {
    if (!broker || !symbol) return;
    const request = ++requestRef.current;
    setBusy(true);
    try {
      // A random date must have candles on every timeframe in use: the step and the charts shown.
      // The shortest of those histories decides where it can start.
      const timeframes = [...new Set([step, setup.timeframe, ...(setup.split ? [setup.rightTimeframe] : [])])];
      const [last, ...firsts] = await Promise.all([
        fetchCandles(broker, symbol, step, 'limit=1'),
        ...timeframes.map(tf => fetchCandles(broker, symbol, tf, 'limit=1&after=1')),
      ]);
      if (request !== requestRef.current) return;
      const missing = timeframes.find((_, i) => firsts[i].length === 0);
      if (missing !== undefined || last.length === 0) {
        setError(`No ${missing ?? step} history of ${symbol} on ${broker}.`);
        return;
      }
      const first = [{ time: Math.max(...firsts.map(candles => candles[0].time)) }];
      for (let attempt = 0; attempt < RANDOM_ATTEMPTS; attempt++) {
        const candidate = randomDate(first[0].time, last[0].time);
        if (candidate === null) break;
        const candles = steppable(await candlesFromStart(broker, symbol, step, candidate, setup.startTime), step);
        if (request !== requestRef.current) return;
        const at = instantForDate(candidate, setup.startTime, candles, step);
        if (at !== null) {
          setDate(candidate);
          startSession(at);
          return;
        }
      }
      setError('No random date with candles was found. Try again.');
    } catch {
      if (request === requestRef.current) setError('The candles could not be loaded. Try again.');
    } finally {
      if (request === requestRef.current) setBusy(false);
    }
  }, [broker, symbol, step, setup.startTime, setup.timeframe, setup.split, setup.rightTimeframe, startSession]);

  const toggleSplit = useCallback(() => setSetup(prev => ({ ...prev, split: !prev.split })), [setSetup]);
  const chartsRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const startDividerDrag = useCallback((e: ReactMouseEvent<HTMLDivElement>) => {
    const area = chartsRef.current;
    if (!area || e.button !== 0) return;
    e.preventDefault();
    const rect = area.getBoundingClientRect();
    setDragging(true);
    const onMove = (ev: MouseEvent) => {
      const ratio = Math.min(RATIO_MAX, Math.max(RATIO_MIN, (ev.clientX - rect.left) / rect.width));
      setSetup(prev => (prev.ratio === ratio ? prev : { ...prev, ratio }));
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      setDragging(false);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [setSetup]);
  useEffect(() => {
    if (!dragging) return;
    document.body.classList.add('chartDividerDragging');
    return () => document.body.classList.remove('chartDividerDragging');
  }, [dragging]);

  // What a saved session keeps: it is saved again by itself when any of this changes.
  const sessionPayload = useMemo((): SessionPayload | null => {
    if (instant === null || !broker || !symbol) return null;
    return {
      broker, symbol, instant,
      data: buildSessionData(
        { step: setup.step, timeframe: setup.timeframe, split: setup.split, rightTimeframe: setup.rightTimeframe, spread: spreadText },
        positions.book, drawings,
      ),
    };
  }, [instant, broker, symbol, setup.step, setup.timeframe, setup.split, setup.rightTimeframe, spreadText, positions.book, drawings]);
  const saved = useBacktestSession(sessionPayload);
  const [saveAsked, setSaveAsked] = useState(false);
  // Leaves the saved session as it is and starts an empty one at the same place.
  const newSession = () => {
    saved.detach();
    positions.reset();
    drawingsRef.current = new Map();
    setDrawings(new Map());
    setForm(null);
    setPositionError(null);
    if (instant !== null) startSession(instant);
  };

  const [sessionsShown, setSessionsShown] = useState(false);
  const [openError, setOpenError] = useState<{ id: number; message: string } | null>(null);
  // The session of the list that waits for the operator to accept losing unsaved work.
  const [openAsked, setOpenAsked] = useState<SessionSummary | null>(null);
  const unsavedWork = saved.saved === null && positions.open.length + positions.pending.length + positions.closed.length > 0;

  // Puts a saved session in place of the one on the page.
  const openSession = async (summary: SessionSummary) => {
    setOpenAsked(null);
    setOpenError(null);
    const fail = (message: string) => setOpenError({ id: summary.id, message });
    try {
      const stored = await apiFetch<SessionSummary & { data: unknown }>(`/backtest-sessions/${summary.id}`);
      const data = readSessionData(stored.data);
      if (!data) return fail('This session was saved in a format this version cannot read.');
      const candles = await fetchCandles(stored.broker, stored.symbol, data.setup.timeframe, 'limit=1');
      if (candles.length === 0) return fail(`There are no ${stored.symbol} candles on ${stored.broker}: this session cannot be opened.`);
      saved.flush();
      requestRef.current += 1;
      setBusy(false);
      setSetup(prev => ({ ...prev, broker: stored.broker, symbol: stored.symbol, step: data.setup.step, timeframe: data.setup.timeframe, split: data.setup.split, rightTimeframe: data.setup.rightTimeframe }));
      setSpreads(prev => ({ ...prev, [`${stored.broker}|${stored.symbol}`]: data.setup.spread }));
      const restored = new Map(Object.entries(data.drawings));
      drawingsRef.current = restored;
      setDrawings(new Map(restored));
      positions.load(data.book);
      sessionIdRef.current += 1;
      setSession({ id: sessionIdRef.current, instant: stored.instant });
      setDate(displayDate(stored.instant - 1));
      setError(null);
      setForm(null);
      setPositionError(null);
      saved.attach({ id: stored.id, name: stored.name }, { broker: stored.broker, symbol: stored.symbol, instant: stored.instant, data });
      setSessionsShown(false);
      setNotebookOpen(true);
    } catch (err) {
      fail(errorMessage(err, 'The session could not be opened. Try again.'));
    }
  };

  // Another date or pair leaves the open positions behind: the operator confirms first.
  const guarded = (action: () => void) => {
    if (waitingCount === 0) action();
    else setDiscardThen(() => action);
  };
  const confirmDiscard = () => {
    sealPositions();
    setForm(null);
    discardThen?.();
    setDiscardThen(null);
  };
  const confirmReset = () => {
    positions.reset();
    setForm(null);
    setPositionError(null);
    setResetAsked(false);
  };

  const changeBroker = (nextBroker: string) => {
    setSetup(prev => ({ ...prev, broker: nextBroker, symbol }));
    setSession(null);
    sealPositions();
    setForm(null);
    void loadDate(date, { broker: nextBroker, symbol }, step, setup.startTime);
  };
  const changeSymbol = (nextSymbol: string) => {
    setSetup(prev => ({ ...prev, broker, symbol: nextSymbol }));
    sealPositions();
    setForm(null);
    void loadDate(date, { broker, symbol: nextSymbol }, step, setup.startTime);
  };
  const changeDate = (nextDate: string) => {
    void loadDate(nextDate, { broker, symbol }, step, setup.startTime);
  };

  const precision = pricePrecision(symbol);
  const editing = form?.mode === 'edit'
    ? positions.open.find(p => p.id === form.id) ?? positions.pending.find(p => p.id === form.id) ?? null
    : null;
  // A position that closed, or an order that executed, while its form was open takes the form with it.
  const activeForm = form?.mode === 'edit' && (!editing || (form.entry !== null) !== (editing.kind !== undefined)) ? null : form;

  const draft = useMemo((): BacktestPosition | null => {
    if (activeForm?.mode !== 'new' || bid === null || instant === null) return null;
    const sl = parseSl(activeForm.sl);
    if (sl === 0) return null;
    const { side } = activeForm;
    const base = { id: DRAFT_ID, broker, symbol, side, openInstant: instant, initialSl: sl, sl, tp: parseTp(activeForm.tp), spread };
    if (activeForm.entry === null) return { ...base, entry: entryPrice(side, bid, spread) };
    const entry = parseSl(activeForm.entry);
    return entry === 0 ? null : { ...base, entry, kind: orderKind(side, entry, bid, spread) };
  }, [activeForm, bid, instant, broker, symbol, spread]);

  const chartPositions = useMemo(
    () => [...positions.open, ...positions.pending].map(p => toChartPosition(p)).concat(draft ? [toChartPosition(draft, true)] : []),
    [positions.open, positions.pending, draft],
  );

  const positionLabel = useCallback((shown: Position, line: PositionLine, price: number): string => {
    const isDraft = shown.ticket === DRAFT_ID;
    const own = isDraft ? draft : positions.open.find(p => p.id === shown.ticket) ?? positions.pending.find(p => p.id === shown.ticket);
    if (!own) return '';
    const digits = pricePrecision(own.symbol);
    const waiting = own.kind !== undefined;
    if (line === 'entry') {
      // The entry of an order follows the pointer while it is dragged.
      const head = `${sideLabel(own).toUpperCase()} @ ${(waiting ? price : own.entry).toFixed(digits)}`;
      if (isDraft) return `${head}  NEW`;
      return waiting || bid === null ? head : `${head}  ${fmtR(currentR(own, bid))}`;
    }
    // A draft and an order are measured against the SL they have now, also while it is dragged.
    const measured = isDraft || waiting ? { ...own, initialSl: line === 'sl' ? price : own.sl } : own;
    return `${line === 'sl' ? 'SL' : 'TP'} ${price.toFixed(digits)}  ${fmtR(rAt(measured, price))}`;
  }, [draft, positions.open, positions.pending, bid]);

  // At the current price, or as a pending order at the entry given.
  const startTrade = useCallback((side: Side, orderEntry?: number) => {
    if (bid === null) return;
    const digits = pricePrecision(symbol);
    const entry = orderEntry ?? entryPrice(side, bid, spread);
    // Where the position leaves right after entering: the SL starts a few pips beyond it.
    const leaves = orderEntry === undefined ? exitPrice(side, bid, spread) : side === 'buy' ? entry - spread : entry + spread;
    const pips = Number(setup.slPips);
    const distance = (pips > 0 ? pips : FALLBACK_SL_PIPS) * pipSize(symbol);
    const sl = side === 'buy' ? leaves - distance : leaves + distance;
    setForm({
      mode: 'new', side, entry: orderEntry === undefined ? null : orderEntry.toFixed(digits),
      sl: sl.toFixed(digits), tp: (entry + (entry - sl) * Number(setup.tpRatio)).toFixed(digits),
    });
    setPositionError(null);
  }, [bid, spread, symbol, setup.slPips, setup.tpRatio]);
  const changeSide = (side: Side) => {
    const entry = activeForm?.entry ? parseSl(activeForm.entry) : 0;
    startTrade(side, entry > 0 ? entry : undefined);
  };

  const { modify, close: closePosition, openNew, place, changeOrder, cancel: cancelPending } = positions;
  const modifyFromChart = useCallback((ticket: number, sl: number, tp: number): boolean => {
    const digits = pricePrecision(symbol);
    const levels = { sl: sl.toFixed(digits), tp: tp > 0 ? tp.toFixed(digits) : '' };
    if (ticket === DRAFT_ID) {
      setForm(prev => (prev?.mode === 'new' ? { ...prev, ...levels } : prev));
      return true;
    }
    if (bid === null || instant === null) return false;
    const order = positions.pending.find(p => p.id === ticket);
    const reason = order
      ? changeOrder(ticket, bid, order.entry, sl, tp > 0 ? tp : null, instant)
      : modify(ticket, bid, sl, tp > 0 ? tp : null, instant);
    setPositionError(reason);
    if (reason !== null) return false;
    setForm(prev => (prev?.mode === 'edit' && prev.id === ticket ? { ...prev, ...levels } : prev));
    return true;
  }, [symbol, bid, instant, modify, changeOrder, positions.pending]);

  const moveEntryFromChart = useCallback((ticket: number, price: number): boolean => {
    const entry = price.toFixed(pricePrecision(symbol));
    if (ticket === DRAFT_ID) {
      setForm(prev => (prev?.mode === 'new' && prev.entry !== null ? { ...prev, entry } : prev));
      return true;
    }
    const order = positions.pending.find(p => p.id === ticket);
    if (!order || bid === null || instant === null) return false;
    const reason = changeOrder(ticket, bid, price, order.sl, order.tp, instant);
    setPositionError(reason);
    if (reason !== null) return false;
    setForm(prev => (prev?.mode === 'edit' && prev.id === ticket ? { ...prev, entry } : prev));
    return true;
  }, [symbol, bid, instant, changeOrder, positions.pending]);

  const editFromChart = useCallback((ticket: number) => {
    const position = positions.open.find(p => p.id === ticket) ?? positions.pending.find(p => p.id === ticket);
    if (!position) return;
    const digits = pricePrecision(position.symbol);
    setForm({
      mode: 'edit', id: ticket, entry: position.kind === undefined ? null : position.entry.toFixed(digits),
      sl: position.sl.toFixed(digits), tp: position.tp === null ? '' : position.tp.toFixed(digits),
    });
    setPositionError(null);
  }, [positions.open, positions.pending]);

  const closeFromChart = useCallback((ticket: number) => {
    if (ticket === DRAFT_ID) { setForm(null); return; }
    if (bid === null || instant === null) return;
    if (positions.pending.some(p => p.id === ticket)) cancelPending(ticket, instant);
    else closePosition(ticket, bid, instant);
    setPositionError(null);
  }, [bid, instant, closePosition, cancelPending, positions.pending]);

  const submitForm = () => {
    if (!activeForm || bid === null || instant === null) return;
    const sl = parseSl(activeForm.sl);
    const tp = parseTp(activeForm.tp);
    const entry = activeForm.entry === null ? null : parseSl(activeForm.entry);
    if (activeForm.mode === 'new') {
      const order = { broker, symbol, side: activeForm.side, bid, spread, sl, tp, instant };
      if (entry === null) openNew(order);
      else place({ ...order, entry });
    } else if ((entry === null ? modify(activeForm.id, bid, sl, tp, instant) : changeOrder(activeForm.id, bid, entry, sl, tp, instant)) !== null) {
      return;
    }
    setForm(null);
    setPositionError(null);
  };

  const tie = positions.ties[0] ?? null;
  const tiedPosition = tie ? positions.open.find(p => p.id === tie.positionId) ?? null : null;
  // An answer of "still open" means the candle executed an order and touched one of its levels.
  const executed = tie?.options.includes('open') ?? false;
  const tieChoices: TieChoice[] = !tie || !tiedPosition ? [] : tie.options.map(option => {
    if (option === 'open') return { value: option, label: 'Still open', variant: 'outlined' };
    const level = option === 'sl' ? tiedPosition.sl : tiedPosition.tp ?? tiedPosition.sl;
    const name = option === 'sl' ? 'SL' : 'TP';
    return { value: option, label: `${name} ${executed ? 'after the entry' : 'first'} · ${fmtR(rAt(tiedPosition, level))}`, variant: option === 'sl' ? 'sell' : 'buy' };
  });
  const tieText = !tie || !tiedPosition ? '' : executed
    ? `The ${baseTimeframe} candle that closed at ${instantText(tie.instant)} executed the ${tiedPosition.side} at ${tiedPosition.entry.toFixed(precision)} and also touched its ${tie.options.includes('sl') ? 'stop loss' : 'take profit'}${tie.options.length > 2 ? ' and its take profit' : ''}. The candle does not say whether that was before or after the entry.`
    : `The ${baseTimeframe} candle that closed at ${instantText(tie.instant)} touched the stop loss and the take profit of the ${tiedPosition.side} opened at ${tiedPosition.entry.toFixed(precision)}. The candle does not say which one was first.`;

  const positionProps = {
    positions: chartPositions,
    positionLabel,
    onModifyPosition: modifyFromChart,
    onEditPosition: editFromChart,
    onClosePosition: closeFromChart,
    onMovePendingEntry: moveEntryFromChart,
    quote: bid !== null && !tied ? { bid, spread } : null,
    onTrade: startTrade,
    loadDrawings,
    saveDrawings,
    trendlineAppearance,
  };

  const sessionsPanel = sessionsShown && !activeForm ? (
    <BacktestSessionsPanel
      width={setup.notebookWidth}
      onWidthChange={notebookWidth => setSetup(prev => ({ ...prev, notebookWidth }))}
      openId={saved.saved?.id ?? null}
      brokers={brokers}
      openError={openError}
      onOpen={summary => { if (unsavedWork) setOpenAsked(summary); else void openSession(summary); }}
      onRenamed={(id, name) => { if (saved.saved?.id === id) saved.rename(name); }}
      onDeleted={id => { if (saved.saved?.id === id) saved.detach(); }}
      onNew={() => guarded(() => { newSession(); setSessionsShown(false); })}
      onBack={() => setSessionsShown(false)}
      onClose={() => { setSessionsShown(false); setNotebookOpen(false); }}
    />
  ) : null;

  return (
    <div className={styles.page}>
      {session ? (
        <div className={styles.workspace}>
        <div
          ref={chartsRef}
          className={setup.split ? styles.chartsSplit : styles.charts}
          style={setup.split ? { gridTemplateColumns: `minmax(0, ${setup.ratio}fr) ${DIVIDER_WIDTH}px minmax(0, ${1 - setup.ratio}fr)` } : undefined}
        >
          <BacktestChart
            broker={broker}
            symbol={symbol}
            timeframe={setup.timeframe}
            onTimeframeChange={timeframe => setSetup(prev => ({ ...prev, timeframe }))}
            sessionId={session.id}
            instant={session.instant}
            stepCandles={stepCandles}
            stepTimeframe={step}
            averages={maTemplates.averagesFor(broker, setup.timeframe)}
            onIndicators={openIndicators}
            splitOn={setup.split}
            onToggleSplit={toggleSplit}
            {...positionProps}
          />
          {setup.split && (
            <>
              <div
                className={dragging ? styles.dividerActive : styles.divider}
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize the charts"
                aria-valuenow={Math.round(setup.ratio * 100)}
                aria-valuemin={RATIO_MIN * 100}
                aria-valuemax={RATIO_MAX * 100}
                onMouseDown={startDividerDrag}
              />
              <BacktestChart
                broker={broker}
                symbol={symbol}
                timeframe={setup.rightTimeframe}
                onTimeframeChange={rightTimeframe => setSetup(prev => ({ ...prev, rightTimeframe }))}
                sessionId={session.id}
                instant={session.instant}
                stepCandles={stepCandles}
                stepTimeframe={step}
                averages={maTemplates.averagesFor(broker, setup.rightTimeframe)}
                onIndicators={openIndicators}
                splitOn
                onToggleSplit={toggleSplit}
                {...positionProps}
              />
            </>
          )}
        </div>
        <BacktestPositionForm
          form={activeForm}
          symbol={symbol}
          bid={bid}
          spread={spread}
          position={editing}
          onChange={setForm}
          onSideChange={changeSide}
          onSubmit={submitForm}
          onCancel={() => setForm(null)}
          onRemove={() => { if (editing) closeFromChart(editing.id); }}
        />
        <div className={styles.overlay}>
        <BacktestNotebook
          width={setup.notebookWidth}
          onWidthChange={notebookWidth => setSetup(prev => ({ ...prev, notebookWidth }))}
          open={notebookOpen && !activeForm && !sessionsShown}
          positions={positions.open}
          pending={positions.pending}
          closed={positions.closed}
          bid={bid}
          onEdit={editFromChart}
          onClosePosition={closeFromChart}
          onReset={() => setResetAsked(true)}
          onClose={() => setNotebookOpen(false)}
          session={{
            name: saved.saved?.name ?? null,
            status: saved.status,
            error: saved.error,
            onSave: () => setSaveAsked(true),
            onRetry: saved.retry,
            onNew: () => guarded(newSession),
            onSessions: () => { setOpenError(null); setSessionsShown(true); },
          }}
        />
        {sessionsPanel}
        </div>
        </div>
      ) : (
        <div className={styles.workspace}>
          <div className={styles.empty}>
            <span className={styles.emptyTitle}>Load a date to start</span>
            <span className={styles.emptyText}>
              Pick a date or press Random. The charts show the market up to the start time, and nothing after it.
            </span>
            <Button variant="outlined" onClick={() => { setOpenError(null); setSessionsShown(true); }}>Saved sessions</Button>
          </div>
          <div className={styles.overlay}>{sessionsPanel}</div>
        </div>
      )}
      <BacktestBar
        brokers={brokers}
        symbols={symbols}
        broker={broker}
        symbol={symbol}
        onBrokerChange={nextBroker => guarded(() => changeBroker(nextBroker))}
        onSymbolChange={nextSymbol => guarded(() => changeSymbol(nextSymbol))}
        date={date}
        onDateChange={nextDate => guarded(() => changeDate(nextDate))}
        onRandom={() => guarded(() => { void loadRandom(); })}
        startTime={setup.startTime}
        onStartTimeChange={startTime => setSetup(prev => ({ ...prev, startTime }))}
        step={step}
        minStep={baseTimeframe}
        onStepChange={step => setSetup(prev => ({ ...prev, step }))}
        onBack={back}
        onForward={forward}
        canBack={canBack}
        canForward={canForward}
        spread={spreadText}
        onSpreadChange={value => setSpreads(prev => ({ ...prev, [pairKey]: value }))}
        slPips={setup.slPips}
        onSlPipsChange={slPips => setSetup(prev => ({ ...prev, slPips }))}
        tpRatio={setup.tpRatio}
        onTpRatioChange={tpRatio => setSetup(prev => ({ ...prev, tpRatio }))}
        tradeNotice={session && deciding.loaded && bid === null ? `There is no ${baseTimeframe} candle of ${symbol} on ${broker} ending at this instant: positions cannot be opened here.` : null}
        positionError={positionError}
        notebookLabel={`${positions.closed.length} · ${fmtR(totalR(positions.closed))}`}
        notebookOpen={notebookOpen}
        onToggleNotebook={() => setNotebookOpen(prev => !prev)}
        busy={busy}
        instantLabel={instant === null ? null : instantLabelOf(instant)}
        error={error}
      />
      {tie && tiedPosition && (
        <BacktestTieDialog
          title={executed ? 'What happened after the entry?' : 'Which came first?'}
          description={tieText}
          choices={tieChoices}
          onAnswer={first => positions.answer(tiedPosition.id, first)}
        />
      )}
      {saveAsked && instant !== null && (
        <BacktestSaveDialog
          title="Save the session"
          note="From now on the session saves itself with every change."
          confirmLabel="Save"
          initialName={`${symbol} · ${dayLabel(new Date((instant - DISPLAY_TIME_SHIFT_SEC) * 1000)).slice(4)}`}
          onSubmit={saved.saveAs}
          onClose={() => setSaveAsked(false)}
        />
      )}
      <ConfirmDialog
        open={openAsked !== null}
        title="Leave the session without saving?"
        description={`The session you are working on is not saved: ${positions.open.length} open ${positions.open.length === 1 ? 'position' : 'positions'}, ${positions.pending.length} pending ${positions.pending.length === 1 ? 'order' : 'orders'} and ${positions.closed.length} closed ${positions.closed.length === 1 ? 'trade' : 'trades'} are lost if you open "${openAsked?.name ?? ''}".`}
        confirmLabel="Open without saving"
        onConfirm={() => { if (openAsked) void openSession(openAsked); }}
        onCancel={() => setOpenAsked(null)}
      />
      <ConfirmDialog
        open={resetAsked}
        title="Reset the notebook?"
        description={`The ${positions.closed.length} closed ${positions.closed.length === 1 ? 'trade is' : 'trades are'} removed and the open positions and pending orders are discarded. The replay stays where it is.`}
        confirmLabel="Reset"
        onConfirm={confirmReset}
        onCancel={() => setResetAsked(false)}
      />
      <ConfirmDialog
        open={discardThen !== null}
        title="Discard what is open?"
        description={`${positions.open.length} open ${positions.open.length === 1 ? 'position' : 'positions'} and ${positions.pending.length} pending ${positions.pending.length === 1 ? 'order' : 'orders'} are discarded without a result. The closed trades stay in the notebook.`}
        confirmLabel="Discard"
        onConfirm={confirmDiscard}
        onCancel={() => setDiscardThen(null)}
      />
      <IndicatorsPanel
        open={indicatorsTimeframe !== null}
        onClose={closeIndicators}
        broker={broker}
        timeframe={indicatorsTimeframe ?? setup.timeframe}
        templates={maTemplates.templates}
        template={maTemplates.templateFor(broker, indicatorsTimeframe ?? setup.timeframe)}
        source={maTemplates.sourceOf(broker, indicatorsTimeframe ?? setup.timeframe)}
        assignmentOf={maTemplates.assignmentOf}
        hidden={maTemplates.hidden}
        onToggleHidden={maTemplates.toggleHidden}
        onAssign={maTemplates.assign}
      />
    </div>
  );
}
