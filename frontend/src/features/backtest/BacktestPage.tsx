import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { apiFetch } from '../../lib/api';
import { useLocalStorage } from '../../lib/useLocalStorage';
import { useMaTemplates } from '../../lib/useMaTemplates';
import { isBrokerVisible, isSymbolVisible, useVisibility } from '../../lib/visibility';
import { DISPLAY_TIME_SHIFT_SEC, TF_SECONDS } from '../chart/candles';
import { IndicatorsPanel } from '../chart/IndicatorsPanel';
import { useChartSymbols } from '../chart/useChartSymbols';
import { BacktestBar } from './BacktestBar';
import { BacktestChart } from './BacktestChart';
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
}

interface Session {
  id: number;
  instant: number;
}

const DEFAULT_SETUP: BacktestSetup = {
  broker: '', symbol: '', startTime: '09:00', step: 'M5', timeframe: 'M5', split: false, rightTimeframe: 'H1', ratio: 0.5,
};
const DIVIDER_WIDTH = 6;
const RATIO_MIN = 0.25;
const RATIO_MAX = 0.75;
const RANDOM_ATTEMPTS = 6;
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
    if (before !== null) setSession({ ...session, instant: before });
  }

  const next = instant === null || !stepStored.loaded ? null : nextInstant(stepCandles, setup.step, instant);
  const previous = instant === null || !stepStored.loaded ? null : previousInstant(stepCandles, setup.step, instant);

  const forward = useCallback(() => {
    if (next !== null) setSession(prev => (prev ? { ...prev, instant: next } : prev));
  }, [next]);
  const back = useCallback(() => {
    if (previous !== null) setSession(prev => (prev ? { ...prev, instant: previous } : prev));
  }, [previous]);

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
  }, []);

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
      const [first, last] = await Promise.all([
        fetchCandles(broker, symbol, setup.step, 'limit=1&after=1'),
        fetchCandles(broker, symbol, setup.step, 'limit=1'),
      ]);
      if (request !== requestRef.current) return;
      if (first.length === 0 || last.length === 0) {
        setError(`No ${setup.step} history of ${symbol} on ${broker}.`);
        return;
      }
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
  }, [broker, symbol, setup.step, setup.startTime, startSession]);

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

  const changeBroker = (nextBroker: string) => {
    setSetup(prev => ({ ...prev, broker: nextBroker, symbol }));
    setSession(null);
    void loadDate(date, { broker: nextBroker, symbol }, setup.step, setup.startTime);
  };
  const changeSymbol = (nextSymbol: string) => {
    setSetup(prev => ({ ...prev, broker, symbol: nextSymbol }));
    void loadDate(date, { broker, symbol: nextSymbol }, setup.step, setup.startTime);
  };
  const changeDate = (nextDate: string) => {
    void loadDate(nextDate, { broker, symbol }, setup.step, setup.startTime);
  };

  return (
    <div className={styles.page}>
      {session ? (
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
              />
            </>
          )}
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
        onBrokerChange={changeBroker}
        onSymbolChange={changeSymbol}
        date={date}
        onDateChange={changeDate}
        onRandom={() => { void loadRandom(); }}
        startTime={setup.startTime}
        onStartTimeChange={startTime => setSetup(prev => ({ ...prev, startTime }))}
        step={setup.step}
        onStepChange={step => setSetup(prev => ({ ...prev, step }))}
        onBack={back}
        onForward={forward}
        canBack={previous !== null}
        canForward={next !== null}
        busy={busy}
        instantLabel={instant === null ? null : instantLabelOf(instant)}
        error={error}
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
