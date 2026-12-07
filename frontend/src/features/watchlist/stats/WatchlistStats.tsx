import { useState, type ReactNode } from 'react';
import { EmptyState, Hint, IsoDateInput, Loading, Segmented, Select, SidePanel } from '../../../shared/ui';
import { useMediaQuery } from '../../../lib/useMediaQuery';
import { useLocalStorage } from '../../../lib/useLocalStorage';
import { isBrokerVisible, isSymbolVisible, useVisibility } from '../../../lib/visibility';
import { DAY_START_HOUR, FROM_HOURS, hourLabel, TARGETS } from '../watchlistFormat';
import { isPairOff, pairsOfBrokers, PAIRS_OFF_KEY, type PairsOff } from '../pairsFilter';
import { WatchlistPairsFilter } from '../WatchlistPairsFilter';
import { DayRChart } from './DayRChart';
import { PairRChart } from './PairRChart';
import { StatsSummary } from './StatsSummary';
import { dayTotals, pairTotals, summaryOf } from './statsMath';
import { DEFAULT_RANGE_DAYS, lastDays, shortDay } from './statsRange';
import { useWatchlistStats } from './useWatchlistStats';
import styles from './WatchlistStats.module.css';

type StatsView = 'day' | 'pair';

const ALL_BROKERS = '';
const VIEWS = [{ value: 'day' as const, label: 'By day' }, { value: 'pair' as const, label: 'By pair' }];

// Spec 076: the Day R of the closed days under a chosen configuration.
export function WatchlistStats() {
  const desktop = useMediaQuery('(min-width: 769px)');
  const visibility = useVisibility();
  const [range, setRange] = useState(() => lastDays(DEFAULT_RANGE_DAYS));
  const [broker, setBroker] = useState(ALL_BROKERS);
  const [fromHour, setFromHour] = useState(DAY_START_HOUR);
  const [target, setTarget] = useState(0);
  const [pairsOff, setPairsOff] = useLocalStorage<PairsOff>(PAIRS_OFF_KEY, {});
  const [view, setView] = useState<StatsView>('day');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { data, loading, error } = useWatchlistStats(range);

  const visibleSignals = data.signals.filter(s => isBrokerVisible(visibility, s.broker) && isSymbolVisible(visibility, s.broker, s.symbol));
  const brokers = [...new Set(visibleSignals.map(s => s.broker))].sort((a, b) => a.localeCompare(b));
  const selectedBroker = brokers.includes(broker) ? broker : ALL_BROKERS;
  const brokerSignals = selectedBroker === ALL_BROKERS ? visibleSignals : visibleSignals.filter(s => s.broker === selectedBroker);
  const pairsByBroker = pairsOfBrokers(brokerSignals, visibility.activeSymbols);
  const signals = brokerSignals.filter(s => !isPairOff(pairsOff, s));
  const filter = { fromHour, target };
  const days = dayTotals({ days: data.days, signals }, filter);
  const pairs = pairTotals({ days: data.days, signals }, filter);

  const filters: ReactNode = (
    <div className={desktop ? styles.filters : styles.filtersStacked}>
      <label className={styles.field}>
        <span className={styles.label}>From day</span>
        <IsoDateInput size="sm" value={range.from} onChange={next => next && setRange({ ...range, from: next })} aria-label="From day" />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>To day</span>
        <IsoDateInput size="sm" value={range.to} onChange={next => next && setRange({ ...range, to: next })} aria-label="To day" />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Broker</span>
        <Select size="sm" value={selectedBroker} onChange={e => setBroker(e.target.value)}>
          <option value={ALL_BROKERS}>All</option>
          {brokers.map(b => <option key={b} value={b}>{b.toUpperCase()}</option>)}
        </Select>
      </label>
      <WatchlistPairsFilter pairsByBroker={pairsByBroker} pairsOff={pairsOff} onChange={setPairsOff} />
      <label className={styles.field}>
        <span className={styles.label}>From</span>
        <Select size="sm" value={String(fromHour)} onChange={e => setFromHour(Number(e.target.value))}>
          {FROM_HOURS.map(h => <option key={h} value={h}>{hourLabel(h)}</option>)}
        </Select>
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Target</span>
        <Select size="sm" value={String(target)} onChange={e => setTarget(Number(e.target.value))}>
          {TARGETS.map(t => <option key={t} value={t}>{t === 0 ? 'Off' : `${t}R`}</option>)}
        </Select>
      </label>
    </div>
  );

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
          {filters}
          <div className={styles.view}><Segmented size="sm" label="Chart" options={VIEWS} value={view} onChange={setView} /></div>
        </div>
      ) : (
        <>
          <button type="button" className={styles.filtersButton} onClick={() => setFiltersOpen(true)}>Filters · {caption}</button>
          <Segmented label="Chart" options={VIEWS} value={view} onChange={setView} stretch />
          <SidePanel open={filtersOpen} title="Stats filters" onClose={() => setFiltersOpen(false)}>
            <div className={styles.sheet}>{filters}</div>
          </SidePanel>
        </>
      )}
      {body}
    </div>
  );
}
