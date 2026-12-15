import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { apiFetch } from '../../lib/api';
import { useLocalStorage } from '../../lib/useLocalStorage';
import { ConfirmDialog } from '../../shared/ui';
import { useMaTemplates } from '../../lib/useMaTemplates';
import { isBrokerVisible, isSymbolVisible, useVisibility } from '../../lib/visibility';
import { DISPLAY_TIME_SHIFT_SEC, TF_SECONDS } from '../chart/candles';
import type { PersistedDrawing, TrendlineAppearance } from '../chart/DrawingTools';
import { IndicatorsPanel } from '../chart/IndicatorsPanel';
import type { PositionLine } from '../chart/LightweightChart';
import { useChartSymbols } from '../chart/useChartSymbols';
import { pipSize, pricePrecision, type Position } from '../journal/utils/position';
import { currentR, entryPrice, exitPrice, rAt, totalR, type BacktestPosition, type Side } from './backtestPositions';
import { BacktestPositionForm } from './BacktestPositionForm';
import { BacktestTieDialog } from './BacktestTieDialog';
import { DRAFT_ID, fmtR, instantText, parseSl, parseTp, toChartPosition, type PositionFormState } from './positionForm';
import { useBacktestPositions } from './useBacktestPositions';
import { BacktestBar } from './BacktestBar';
import { BacktestChart } from './BacktestChart';
import { BacktestNotebook } from './BacktestNotebook';
import { instantForDate, nextInstant, previousInstant, randomDate, steppable, type StepTimeframe } from './replayCandles';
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
}

interface Session {
  id: number;
  instant: number;
}

const DEFAULT_SETUP: BacktestSetup = {
  broker: '', symbol: '', startTime: '09:00', step: 'M5', timeframe: 'M5', split: false, rightTimeframe: 'H1', ratio: 0.5, notebookWidth: 360,
};
const DIVIDER_WIDTH = 6;
const RATIO_MIN = 0.25;
const RATIO_MAX = 0.75;
const RANDOM_ATTEMPTS = 6;
const NO_DRAWINGS: PersistedDrawing[] = [];
const DEFAULT_TRENDLINE: TrendlineAppearance = { color: '#8c8c8c', style: 'dashed', width: 1 };
const M5_SEC = 300;
const M5_MARGIN = 300;
const M5_STEPS_AHEAD = 4;
// Where the form places the SL of a new position, for the operator to drag.
const DRAFT_SL_PIPS = 10;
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
  const brokers = useMemo(() => allBrokers.filter(b => isBrokerVisible(visibility, b)), [allBrokers, visibility]);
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
  const saveDrawings = useCallback((key: string, items: PersistedDrawing[]) => { drawingsRef.current.set(key, items); }, []);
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

  const instant = session?.instant ?? null;
  const stepStored = useReplayCandles(broker, symbol, setup.step, session?.id ?? 0, instant);
  const stepCandles = useMemo(() => steppable(stepStored.candles, setup.step), [stepStored.candles, setup.step]);

  // A larger step can leave the instant inside one of its candles: it goes back to that
  // candle's start, so nothing later is shown.
  if (session && stepStored.loaded && stepCandles.length > 0) {
    const stepSec = TF_SECONDS[setup.step];
    const aligned = stepCandles.some(c => c.time + stepSec === session.instant);
    const before = aligned ? null : previousInstant(stepCandles, setup.step, session.instant);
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

  // Positions are resolved on M5 candles whatever the step, and priced at the M5 close of the instant.
  // Kept a few steps ahead, so a long step (a D1 candle is 288 of M5) does not wait for the network.
  const m5 = useReplayCandles(broker, symbol, 'M5', session?.id ?? 0, instant, Math.max(M5_MARGIN, (TF_SECONDS[setup.step] / M5_SEC) * M5_STEPS_AHEAD));
  const bid = useMemo(() => {
    if (instant === null || !m5.loaded) return null;
    for (let i = m5.candles.length - 1; i >= 0; i--) {
      const end = m5.candles[i].time + M5_SEC;
      if (end === instant) return m5.candles[i].close;
      if (end < instant) break;
    }
    return null;
  }, [m5.candles, m5.loaded, instant]);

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

  const next = instant === null || !stepStored.loaded ? null : nextInstant(stepCandles, setup.step, instant);
  const previous = instant === null || !stepStored.loaded ? null : previousInstant(stepCandles, setup.step, instant);

  const tied = positions.ties.length > 0;
  const lastM5End = m5.candles.length > 0 ? m5.candles[m5.candles.length - 1].time + M5_SEC : 0;
  // With open positions the step waits for the M5 candles that decide them.
  const m5Ready = positions.open.length === 0 || (m5.loaded && (!m5.hasNewer || (next !== null && lastM5End >= next)));
  const canForward = next !== null && !tied && m5Ready;
  const canBack = previous !== null && !tied;

  const { advance } = positions;
  const forward = useCallback(() => {
    if (!canForward || next === null || instant === null) return;
    advance(m5.candles, instant, next);
    setPositionError(null);
    setSession(prev => (prev ? { ...prev, instant: next } : prev));
  }, [canForward, next, instant, advance, m5.candles]);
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
      if (e.key === 'ArrowRight') { e.preventDefault(); moveRef.current.forward(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); moveRef.current.back(); }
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
      // A random date must have candles on every timeframe in use: the step, the charts shown
      // and M5, which positions need. The shortest of those histories decides where it can start.
      const timeframes = [...new Set([setup.step, setup.timeframe, ...(setup.split ? [setup.rightTimeframe] : []), 'M5'])];
      const [last, ...firsts] = await Promise.all([
        fetchCandles(broker, symbol, setup.step, 'limit=1'),
        ...timeframes.map(tf => fetchCandles(broker, symbol, tf, 'limit=1&after=1')),
      ]);
      if (request !== requestRef.current) return;
      const missing = timeframes.find((_, i) => firsts[i].length === 0);
      if (missing !== undefined || last.length === 0) {
        setError(`No ${missing ?? setup.step} history of ${symbol} on ${broker}.`);
        return;
      }
      const first = [{ time: Math.max(...firsts.map(candles => candles[0].time)) }];
      for (let attempt = 0; attempt < RANDOM_ATTEMPTS; attempt++) {
        const candidate = randomDate(first[0].time, last[0].time);
        if (candidate === null) break;
        const candles = steppable(await candlesFromStart(broker, symbol, setup.step, candidate, setup.startTime), setup.step);
        if (request !== requestRef.current) return;
        const at = instantForDate(candidate, setup.startTime, candles, setup.step);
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
  }, [broker, symbol, setup.step, setup.startTime, setup.timeframe, setup.split, setup.rightTimeframe, startSession]);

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

  // Another date or pair leaves the open positions behind: the operator confirms first.
  const guarded = (action: () => void) => {
    if (positions.open.length === 0) action();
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
    void loadDate(date, { broker: nextBroker, symbol }, setup.step, setup.startTime);
  };
  const changeSymbol = (nextSymbol: string) => {
    setSetup(prev => ({ ...prev, broker, symbol: nextSymbol }));
    sealPositions();
    setForm(null);
    void loadDate(date, { broker, symbol: nextSymbol }, setup.step, setup.startTime);
  };
  const changeDate = (nextDate: string) => {
    void loadDate(nextDate, { broker, symbol }, setup.step, setup.startTime);
  };

  const precision = pricePrecision(symbol);
  const editing = form?.mode === 'edit' ? positions.open.find(p => p.id === form.id) ?? null : null;
  // A position that closed while its form was open takes the form with it.
  const activeForm = form?.mode === 'edit' && !editing ? null : form;

  const draft = useMemo((): BacktestPosition | null => {
    if (activeForm?.mode !== 'new' || bid === null || instant === null) return null;
    const sl = parseSl(activeForm.sl);
    if (sl === 0) return null;
    return {
      id: DRAFT_ID, broker, symbol, side: activeForm.side, openInstant: instant,
      entry: entryPrice(activeForm.side, bid, spread), initialSl: sl, sl, tp: parseTp(activeForm.tp), spread,
    };
  }, [activeForm, bid, instant, broker, symbol, spread]);

  const chartPositions = useMemo(
    () => [...positions.open.map(p => toChartPosition(p)), ...(draft ? [toChartPosition(draft, true)] : [])],
    [positions.open, draft],
  );

  const positionLabel = useCallback((shown: Position, line: PositionLine, price: number): string => {
    const isDraft = shown.ticket === DRAFT_ID;
    const own = isDraft ? draft : positions.open.find(p => p.id === shown.ticket);
    if (!own) return '';
    const digits = pricePrecision(own.symbol);
    if (line === 'entry') {
      const head = `${own.side === 'buy' ? 'BUY' : 'SELL'} @ ${own.entry.toFixed(digits)}`;
      if (isDraft) return `${head}  NEW`;
      return bid === null ? head : `${head}  ${fmtR(currentR(own, bid))}`;
    }
    // The SL of a draft is its own measure of risk, also while it is dragged.
    const measured = isDraft && line === 'sl' ? { ...own, initialSl: price } : own;
    return `${line === 'sl' ? 'SL' : 'TP'} ${price.toFixed(digits)}  ${fmtR(rAt(measured, price))}`;
  }, [draft, positions.open, bid]);

  const startTrade = (side: Side) => {
    if (bid === null) return;
    const entry = entryPrice(side, bid, spread);
    const distance = DRAFT_SL_PIPS * pipSize(symbol);
    const sl = side === 'buy' ? exitPrice(side, bid, spread) - distance : exitPrice(side, bid, spread) + distance;
    setForm({ mode: 'new', side, sl: sl.toFixed(precision), tp: (entry + (entry - sl)).toFixed(precision) });
    setPositionError(null);
  };

  const { modify, close: closePosition, openNew } = positions;
  const modifyFromChart = useCallback((ticket: number, sl: number, tp: number): boolean => {
    const digits = pricePrecision(symbol);
    const levels = { sl: sl.toFixed(digits), tp: tp > 0 ? tp.toFixed(digits) : '' };
    if (ticket === DRAFT_ID) {
      setForm(prev => (prev?.mode === 'new' ? { ...prev, ...levels } : prev));
      return true;
    }
    if (bid === null || instant === null) return false;
    const reason = modify(ticket, bid, sl, tp > 0 ? tp : null, instant);
    setPositionError(reason);
    if (reason !== null) return false;
    setForm(prev => (prev?.mode === 'edit' && prev.id === ticket ? { ...prev, ...levels } : prev));
    return true;
  }, [symbol, bid, instant, modify]);

  const editFromChart = useCallback((ticket: number) => {
    const position = positions.open.find(p => p.id === ticket);
    if (!position) return;
    const digits = pricePrecision(position.symbol);
    setForm({ mode: 'edit', id: ticket, sl: position.sl.toFixed(digits), tp: position.tp === null ? '' : position.tp.toFixed(digits) });
    setPositionError(null);
  }, [positions.open]);

  const closeFromChart = useCallback((ticket: number) => {
    if (ticket === DRAFT_ID) { setForm(null); return; }
    if (bid === null || instant === null) return;
    closePosition(ticket, bid, instant);
    setPositionError(null);
  }, [bid, instant, closePosition]);

  const submitForm = () => {
    if (!activeForm || bid === null || instant === null) return;
    const sl = parseSl(activeForm.sl);
    const tp = parseTp(activeForm.tp);
    if (activeForm.mode === 'new') openNew({ broker, symbol, side: activeForm.side, bid, spread, sl, tp, instant });
    else if (modify(activeForm.id, bid, sl, tp, instant) !== null) return;
    setForm(null);
    setPositionError(null);
  };

  const tie = positions.ties[0] ?? null;
  const tiedPosition = tie ? positions.open.find(p => p.id === tie.positionId) ?? null : null;

  const positionProps = {
    positions: chartPositions,
    positionLabel,
    onModifyPosition: modifyFromChart,
    onEditPosition: editFromChart,
    onClosePosition: closeFromChart,
    loadDrawings,
    saveDrawings,
    trendlineAppearance,
  };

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
            stepTimeframe={setup.step}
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
                stepTimeframe={setup.step}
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
          onSideChange={startTrade}
          onSubmit={submitForm}
          onCancel={() => setForm(null)}
          onClosePosition={() => { if (editing) closeFromChart(editing.id); }}
        />
        <div className={styles.overlay}>
        <BacktestNotebook
          width={setup.notebookWidth}
          onWidthChange={notebookWidth => setSetup(prev => ({ ...prev, notebookWidth }))}
          open={notebookOpen && !activeForm}
          positions={positions.open}
          closed={positions.closed}
          bid={bid}
          onEdit={editFromChart}
          onClosePosition={closeFromChart}
          onReset={() => setResetAsked(true)}
          onClose={() => setNotebookOpen(false)}
        />
        </div>
        </div>
      ) : (
        <div className={styles.empty}>
          <span className={styles.emptyTitle}>Load a date to start</span>
          <span className={styles.emptyText}>
            Pick a date or press Random. The charts show the market up to the start time, and nothing after it.
          </span>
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
        step={setup.step}
        onStepChange={step => setSetup(prev => ({ ...prev, step }))}
        onBack={back}
        onForward={forward}
        canBack={canBack}
        canForward={canForward}
        spread={spreadText}
        onSpreadChange={value => setSpreads(prev => ({ ...prev, [pairKey]: value }))}
        onBuy={() => startTrade('buy')}
        onSell={() => startTrade('sell')}
        canTrade={bid !== null && !tied}
        tradeNotice={session && m5.loaded && bid === null ? `Positions need M5 candles: there is no M5 candle of ${symbol} on ${broker} at this instant. You can still replay this date.` : null}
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
          title="Which came first?"
          description={`The M5 candle that closed at ${instantText(tie.instant)} touched the stop loss and the take profit of the ${tiedPosition.side} opened at ${tiedPosition.entry.toFixed(precision)}. The candle does not say which one was first.`}
          slLabel={`SL first · ${fmtR(rAt(tiedPosition, tiedPosition.sl))}`}
          tpLabel={`TP first · ${fmtR(rAt(tiedPosition, tiedPosition.tp ?? tiedPosition.sl))}`}
          onAnswer={first => positions.answer(tiedPosition.id, first)}
        />
      )}
      <ConfirmDialog
        open={resetAsked}
        title="Reset the notebook?"
        description={`The ${positions.closed.length} closed ${positions.closed.length === 1 ? 'trade is' : 'trades are'} removed and the open positions are discarded. The replay stays where it is.`}
        confirmLabel="Reset"
        onConfirm={confirmReset}
        onCancel={() => setResetAsked(false)}
      />
      <ConfirmDialog
        open={discardThen !== null}
        title="Discard the open positions?"
        description={`${positions.open.length === 1 ? 'The open position is' : `The ${positions.open.length} open positions are`} discarded without a result. The closed trades stay in the notebook.`}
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
