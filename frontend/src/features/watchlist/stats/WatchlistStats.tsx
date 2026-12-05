import { useState, type ReactNode } from 'react';
import { EmptyState, Hint, IsoDateInput, Loading, Segmented, Select, SidePanel } from '../../../shared/ui';
import { useMediaQuery } from '../../../lib/useMediaQuery';
import { isBrokerVisible, isSymbolVisible, useVisibility } from '../../../lib/visibility';
import { DAY_START_HOUR, FROM_HOURS, hourLabel, TARGETS } from '../watchlistFormat';
import { DayRChart } from './DayRChart';
import { PairRChart } from './PairRChart';
import { StatsConfigBar } from './StatsConfigBar';
import { StatsSummary } from './StatsSummary';
import { dayTotals, pairTotals, summaryOf } from './statsMath';
import { daysBetween, DEFAULT_RANGE_DAYS, lastDays, shortDay } from './statsRange';
import { useStatsConfigs, type StatsConfig } from './useStatsConfigs';
import { useWatchlistStats } from './useWatchlistStats';
import styles from './WatchlistStats.module.css';

type StatsView = 'day' | 'pair';

const ALL_BROKERS = '';
const VIEWS = [{ value: 'day' as const, label: 'By day' }, { value: 'pair' as const, label: 'By pair' }];

// Spec 076: the Day R of the closed days under a chosen configuration.
export function WatchlistStats() {
  const desktop = useMediaQuery('(min-width: 769px)');
  const visibility = useVisibility();
  const { configs, save } = useStatsConfigs();
  const [configId, setConfigId] = useState<number | null>(null);
  const [range, setRange] = useState(() => lastDays(DEFAULT_RANGE_DAYS));
  const [broker, setBroker] = useState(ALL_BROKERS);
  const [fromHour, setFromHour] = useState(DAY_START_HOUR);
  const [target, setTarget] = useState(0);
  const [view, setView] = useState<StatsView>('day');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { data, loading, error } = useWatchlistStats(range);

  const visibleSignals = data.signals.filter(s => isBrokerVisible(visibility, s.broker) && isSymbolVisible(visibility, s.broker, s.symbol));
  const brokers = [...new Set(visibleSignals.map(s => s.broker))].sort((a, b) => a.localeCompare(b));
  const selectedBroker = brokers.includes(broker) ? broker : ALL_BROKERS;
  const signals = selectedBroker === ALL_BROKERS ? visibleSignals : visibleSignals.filter(s => s.broker === selectedBroker);
  const filter = { fromHour, target };
  const days = dayTotals({ days: data.days, signals }, filter);
  const pairs = pairTotals({ days: data.days, signals }, filter);
  const current = { broker: selectedBroker || null, fromHour, target, rangeDays: daysBetween(range.from, range.to) };

  const edit = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setConfigId(null);
  };

  const pick = (config: StatsConfig | null) => {
    setConfigId(config?.id ?? null);
    if (!config) return;
    setBroker(config.broker ?? ALL_BROKERS);
    setFromHour(config.fromHour);
    setTarget(config.target);
    setRange(lastDays(config.rangeDays));
  };

  const saveConfigs = async (next: StatsConfig[], pickName: string | null) => {
    const saved = await save(next);
    const picked = pickName === null ? null : saved.find(c => c.name === pickName) ?? null;
    setConfigId(picked?.id ?? null);
  };

  const filters: ReactNode = (
    <div className={desktop ? styles.filters : styles.filtersStacked}>
      <label className={styles.field}>
        <span className={styles.label}>From day</span>
        <IsoDateInput size="sm" value={range.from} onChange={next => next && edit(setRange)({ ...range, from: next })} aria-label="From day" />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>To day</span>
        <IsoDateInput size="sm" value={range.to} onChange={next => next && edit(setRange)({ ...range, to: next })} aria-label="To day" />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Broker</span>
        <Select size="sm" value={selectedBroker} onChange={e => edit(setBroker)(e.target.value)}>
          <option value={ALL_BROKERS}>All</option>
          {brokers.map(b => <option key={b} value={b}>{b.toUpperCase()}</option>)}
        </Select>
      </label>
      <label className={styles.field}>
        <span className={styles.label}>From</span>
        <Select size="sm" value={String(fromHour)} onChange={e => edit(setFromHour)(Number(e.target.value))}>
          {FROM_HOURS.map(h => <option key={h} value={h}>{hourLabel(h)}</option>)}
        </Select>
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Target</span>
        <Select size="sm" value={String(target)} onChange={e => edit(setTarget)(Number(e.target.value))}>
          {TARGETS.map(t => <option key={t} value={t}>{t === 0 ? 'Off' : `${t}R`}</option>)}
        </Select>
      </label>
    </div>
  );

  const configBar = <StatsConfigBar configs={configs} selectedId={configId} current={current} onPick={pick} onSave={saveConfigs} />;
  const caption = `${shortDay(range.from)} – ${shortDay(range.to)} · ${selectedBroker ? selectedBroker.toUpperCase() : 'All'} · ${hourLabel(fromHour)} · ${target === 0 ? 'Off' : `${target}R`}`;

  const body = (() => {
    if (range.from > range.to) return <Hint tone="error">From day must not be after To day.</Hint>;
    if (loading) return <Loading />;
    if (error) return <Hint tone="error">Could not load the stats.</Hint>;
    if (days.length === 0) return <EmptyState>No stored days in this range.</EmptyState>;
    return (
      <>
        <StatsSummary summary={summaryOf(days)} />
        {view === 'day' ? <DayRChart days={days} /> : <PairRChart pairs={pairs} showBroker={selectedBroker === ALL_BROKERS && brokers.length > 1} />}
      </>
    );
  })();

  return (
    <div className={styles.stats}>
      {desktop ? (
        <div className={styles.toolbar}>
          {configBar}
          <span className={styles.divider} aria-hidden="true" />
          {filters}
          <div className={styles.view}><Segmented size="sm" label="Chart" options={VIEWS} value={view} onChange={setView} /></div>
        </div>
      ) : (
        <>
          <button type="button" className={styles.filtersButton} onClick={() => setFiltersOpen(true)}>Filters · {caption}</button>
          <Segmented label="Chart" options={VIEWS} value={view} onChange={setView} stretch />
          <SidePanel open={filtersOpen} title="Stats filters" onClose={() => setFiltersOpen(false)}>
            <div className={styles.sheet}>{configBar}{filters}</div>
          </SidePanel>
        </>
      )}
      {body}
    </div>
  );
}
