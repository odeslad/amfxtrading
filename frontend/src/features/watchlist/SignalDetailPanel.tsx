import { useEffect, useRef } from 'react';
import { EmptyState, IconButton, IsoDateInput, Loading, Section, Select, Table, type TableColumn } from '../../shared/ui';
import { IconCross } from '../../shared/ui/icons';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { isBrokerVisible, useVisibility, visibleSymbols, type Visibility } from '../../lib/visibility';
import { brokerToday, madridTime, useSignalDetail, type DetailQuery, type SignalDetail } from './useSignalDetail';
import { RValue } from './WatchlistTable';
import { crossedFrom, optionalPips, riskText, withTarget } from './watchlistFormat';
import { inPause } from '../strategies/strategyRules';
import { signalTp } from '../strategies/tpCase';
import type { StrategySettings } from '../../lib/useStrategies';
import styles from './SignalDetailPanel.module.css';

interface SignalDetailPanelProps {
  query: DetailQuery;
  fromHour: number;
  settings: StrategySettings;
  onChange: (next: DetailQuery) => void;
  onClose: () => void;
}

interface NumberedSignal extends SignalDetail {
  index: number;
  nextAt: string | null;   // the cross of the signal that replaced it
  dayClosed: boolean;      // a past day: an open signal ended at 23:00
  targetAt: string | null; // when it reached the chosen target R
}

type Side = SignalDetail['direction'];

const sortedPairs = (visibility: Visibility, broker: string): string[] =>
  visibleSymbols(visibility, broker, visibility.activeSymbols[broker] ?? []).slice().sort((a, b) => a.localeCompare(b));

const withCurrent = (list: string[], current: string): string[] => (list.includes(current) ? list : [current, ...list]);

function SideText({ side }: { side: Side }) {
  return <span className={side === 'buy' ? styles.buy : styles.sell}>{side.toUpperCase()}</span>;
}

// The result with the TP of the signal's case (spec 095): reached, it closes the trade there.
function targetResult(signal: SignalDetail, target: number): Pick<SignalDetail, 'r' | 'resultPips'> {
  const r = withTarget(signal.r, signal.mfeR, target);
  if (r === signal.r) return { r: signal.r, resultPips: signal.resultPips };
  return { r, resultPips: r === null ? null : Math.round(r * signal.riskPips * 10) / 10 };
}

// How the signal ended: its stop, the next signal, the end of a past day, or still open.
function Exit({ signal }: { signal: NumberedSignal }) {
  if (signal.targetAt) return <span className={styles.buy}>target {madridTime(signal.targetAt)}</span>;
  if (signal.stoppedAt) return <span className={styles.sell}>stop {madridTime(signal.stoppedAt)}</span>;
  if (signal.nextAt) return <span className={styles.muted}>next {madridTime(signal.nextAt)}</span>;
  if (signal.dayClosed) return <span className={styles.muted}>23:00</span>;
  return <span className={styles.opened}>opened</span>;
}

// The MAE in red once it reached the stop (-1R).
function MaeValue({ r }: { r: number | null }) {
  if (r === null) return <span className={styles.muted}>—</span>;
  return <span className={r <= -1 ? styles.sell : undefined}>{r.toFixed(2)}R</span>;
}

function Result({ signal }: { signal: SignalDetail }) {
  return <><RValue r={signal.r} /> · {optionalPips(signal.resultPips)}</>;
}

const COLUMNS: TableColumn<NumberedSignal>[] = [
  { key: 'index', label: '#', mono: true, render: s => <span className={styles.muted}>{s.index}</span> },
  { key: 'cross', label: 'Cross', mono: true, render: s => madridTime(s.crossAt) },
  { key: 'side', label: 'Side', mono: true, render: s => <SideText side={s.direction} /> },
  { key: 'entry', label: 'Entry', align: 'right', mono: true, render: s => s.price },
  { key: 'stop', label: 'Stop', align: 'right', mono: true, render: s => s.stop },
  { key: 'risk', label: 'Risk', align: 'right', mono: true, render: s => riskText(s.riskPips) },
  { key: 'exit', label: 'Exit', align: 'right', mono: true, render: s => <Exit signal={s} /> },
  { key: 'mfe', label: 'MFE', align: 'right', mono: true, render: s => <RValue r={s.mfeR} /> },
  { key: 'mfePips', label: 'MFE Pips', align: 'right', mono: true, render: s => optionalPips(s.mfePips) },
  { key: 'mfeAt', label: 'MFE at', align: 'right', mono: true, render: s => madridTime(s.bestAt) },
  { key: 'mae', label: 'MAE', align: 'right', mono: true, render: s => <MaeValue r={s.maeR} /> },
  { key: 'maePips', label: 'MAE Pips', align: 'right', mono: true, render: s => optionalPips(s.maePips) },
  { key: 'maeAt', label: 'MAE at', align: 'right', mono: true, render: s => madridTime(s.maeAt) },
  { key: 'result', label: 'Result', align: 'right', mono: true, render: s => <Result signal={s} /> },
];

function SignalCard({ signal }: { signal: NumberedSignal }) {
  return (
    <div className={styles.card}>
      <div className={styles.cardTop}>
        <span>#{signal.index} · {madridTime(signal.crossAt)} <SideText side={signal.direction} /></span>
        <span><Result signal={signal} /></span>
      </div>
      <div className={styles.cardFields}>
        <div><div className={styles.fieldLabel}>Entry / stop</div><div className={styles.fieldValue}>{signal.price} / {signal.stop}</div></div>
        <div><div className={styles.fieldLabel}>Risk</div><div className={styles.fieldValue}>{riskText(signal.riskPips)}</div></div>
        <div><div className={styles.fieldLabel}>Exit</div><div className={styles.fieldValue}><Exit signal={signal} /></div></div>
        <div><div className={styles.fieldLabel}>MFE</div><div className={styles.fieldValue}><RValue r={signal.mfeR} /> · {optionalPips(signal.mfePips)}</div></div>
        <div><div className={styles.fieldLabel}>MFE at</div><div className={styles.fieldValue}>{madridTime(signal.bestAt)}</div></div>
        <div><div className={styles.fieldLabel}>MAE</div><div className={styles.fieldValue}><MaeValue r={signal.maeR} /> · {optionalPips(signal.maePips)}</div></div>
        <div><div className={styles.fieldLabel}>MAE at</div><div className={styles.fieldValue}>{madridTime(signal.maeAt)}</div></div>
      </div>
    </div>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <EmptyState>
      <span className={styles.emptyTitle}>{title}</span>
      <span className={styles.emptyText}>{text}</span>
    </EmptyState>
  );
}

// Spec 074: every signal of one pair on one day, under the watchlist.
export function SignalDetailPanel({ query, fromHour, settings, onChange, onClose }: SignalDetailPanelProps) {
  const { detail, loading, error } = useSignalDetail(query);
  const visibility = useVisibility();
  const compact = useMediaQuery('(max-width: 768px)');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [query.broker, query.symbol]);

  const brokers = Object.keys(visibility.activeSymbols).filter(b => isBrokerVisible(visibility, b)).sort((a, b) => a.localeCompare(b));
  const isToday = query.day === brokerToday();
  const list = detail?.signals ?? [];
  const d1State = detail?.d1State ?? null;
  const signals: NumberedSignal[] = list.map((s, i) => {
    const target = signalTp(settings, s.direction, d1State);
    return {
    ...s,
    ...targetResult(s, target),
    index: i + 1,
    nextAt: s.stoppedAt ? null : list[i + 1]?.crossAt ?? null,
    dayClosed: !isToday,
    targetAt: s.targetsAt.find(t => t.r === target)?.at ?? null,
    };
  }).filter(s => crossedFrom(s.crossAt, fromHour) && !inPause(s.crossAt, settings.pauseFrom, settings.pauseTo));

  const changeBroker = (broker: string) => {
    const pairs = sortedPairs(visibility, broker);
    onChange({ ...query, broker, symbol: pairs.includes(query.symbol) ? query.symbol : pairs[0] ?? query.symbol });
  };

  const selectors = (
    <div className={styles.selectors}>
      <label className={styles.field}>
        <span className={styles.label}>Day</span>
        <IsoDateInput size="sm" value={query.day} onChange={day => day && onChange({ ...query, day })} aria-label="Day" />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Broker</span>
        <Select size="sm" value={query.broker} onChange={e => changeBroker(e.target.value)}>
          {withCurrent(brokers, query.broker).map(b => <option key={b} value={b}>{b.toUpperCase()}</option>)}
        </Select>
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Pair</span>
        <Select size="sm" value={query.symbol} onChange={e => onChange({ ...query, symbol: e.target.value })}>
          {withCurrent(sortedPairs(visibility, query.broker), query.symbol).map(s => <option key={s} value={s}>{s}</option>)}
        </Select>
      </label>
    </div>
  );

  const summary = detail?.hasData && (
    <p className={styles.summary}>
      {detail.joined
        ? <>Joined at {madridTime(detail.joined.at)} · <SideText side={detail.joined.direction} /> · {signals.length} {signals.length === 1 ? 'signal' : 'signals'}{isToday && ' · updates at every M5 close'}</>
        : 'Did not join the watchlist'}
    </p>
  );

  const body = loading ? <Loading /> : error
    ? <Empty title="Could not load the signals" text={`${error}. Change the day, broker or pair, or reload the page, to try again.`} />
    : !detail?.hasData
    ? <Empty title="No data for that day" text="There are no stored candles of this pair for that day (weekend, market closed or not synced)." />
    : signals.length === 0
      ? <Empty title="No signal that day" text={detail.joined ? 'The pair joined the watchlist but the M5 EMAs never crossed in the H1 trend\'s direction after touching the zone.' : 'The price never reached the H1 zone with the M5 EMAs against the trend.'} />
      : <Table columns={COLUMNS} rows={signals} rowKey={s => s.crossAt} renderCard={s => <SignalCard signal={s} />} />;

  return (
    <div ref={ref}>
      <Section
        title={<span className={styles.title}>Signal detail</span>}
        accent="orange"
        flush
        actions={(
          <>
            {!compact && selectors}
            <IconButton icon={<IconCross />} label="Close" size="sm" onClick={onClose} />
          </>
        )}
      >
        {compact && <div className={styles.compactSelectors}>{selectors}</div>}
        {summary}
        {body}
      </Section>
    </div>
  );
}
