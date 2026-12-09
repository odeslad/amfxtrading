import { useState, type ReactNode } from 'react';
import { EmptyState, Hint, IsoDateInput, Loading, Segmented, Select, SidePanel } from '../../../shared/ui';
import { useMediaQuery } from '../../../lib/useMediaQuery';
import { isBrokerVisible, isSymbolVisible, useVisibility } from '../../../lib/visibility';
import { hourLabel } from '../watchlistFormat';
import { inVariant } from '../../strategies/crosses';
import type { Strategy, Variant } from '../../../lib/useStrategies';
import { targetLabel } from '../../engine/engineOptions';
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

interface WatchlistStatsProps {
  strategy: Strategy;
  variant: Variant;
}

// Spec 076: the Day R of the closed days; spec 093 reads them under the desk's variant and the strategy's pause.
export function WatchlistStats({ strategy, variant }: WatchlistStatsProps) {
  const desktop = useMediaQuery('(min-width: 769px)');
  const visibility = useVisibility();
  const [range, setRange] = useState(() => lastDays(DEFAULT_RANGE_DAYS));
  const [broker, setBroker] = useState(ALL_BROKERS);
  const [view, setView] = useState<StatsView>('day');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { data, loading, error } = useWatchlistStats(range);

  const visibleSignals = data.signals.filter(s => isBrokerVisible(visibility, s.broker) && isSymbolVisible(visibility, s.broker, s.symbol));
  const brokers = [...new Set(visibleSignals.map(s => s.broker))].sort((a, b) => a.localeCompare(b));
  const selectedBroker = brokers.includes(broker) ? broker : ALL_BROKERS;
  const brokerSignals = selectedBroker === ALL_BROKERS ? visibleSignals : visibleSignals.filter(s => s.broker === selectedBroker);
  const signals = brokerSignals.filter(s => inVariant(variant, s.symbol));
  const { fromHour, target } = variant;
  const filter = { fromHour, target, pause: { from: strategy.settings.pauseFrom, to: strategy.settings.pauseTo } };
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
    </div>
  );

  const caption = `${shortDay(range.from)} – ${shortDay(range.to)} · ${selectedBroker ? selectedBroker.toUpperCase() : 'All'} · ${hourLabel(fromHour)} · ${targetLabel(target)}`;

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
