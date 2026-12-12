import { useState, type ReactNode } from 'react';
import { EmptyState, Hint, IsoDateInput, Loading, Segmented, Select, SidePanel, StatTile } from '../../../shared/ui';
import { useMediaQuery } from '../../../lib/useMediaQuery';
import { isBrokerVisible, isSymbolVisible, useVisibility } from '../../../lib/visibility';
import { hourLabel } from '../watchlistFormat';
import { inVariant } from '../../strategies/crosses';
import { SWING_ID, type Strategy, type Variant } from '../../../lib/useStrategies';
import { useSwingStats } from '../../swing/useSwingStats';
import { exitShares, swingDayTotals, swingPairTotals, type ExitShares } from '../../swing/swingStats';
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

// Spec 100: how the closed swing trades ended.
function ExitsTile({ shares }: { shares: ExitShares | null }) {
  const value = shares === null ? '—' : (
    <span className={styles.exits}>
      <span className={styles.exitStop}>stop {shares.stop}%</span> · <span className={styles.exitEma}>ema {shares.ema}%</span> · <span className={styles.exitTp}>tp {shares.tp}%</span>
    </span>
  );
  return <StatTile label="Exits" value={value} />;
}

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
  const isSwing = strategy.id === SWING_ID;
  const dayStats = useWatchlistStats(range, strategy.recompute !== null, !isSwing);
  const swingStats = useSwingStats(range, isSwing);
  const { data } = dayStats;
  const { loading, error } = isSwing ? swingStats : dayStats;

  const inView = <T extends { broker: string; symbol: string }>(items: T[]): T[] =>
    items.filter(item => isBrokerVisible(visibility, item.broker) && isSymbolVisible(visibility, item.broker, item.symbol));
  const visibleSignals = inView(data.signals);
  const visibleTrades = inView(swingStats.trades);
  const brokers = [...new Set((isSwing ? visibleTrades : visibleSignals).map(item => item.broker))].sort((a, b) => a.localeCompare(b));
  const selectedBroker = brokers.includes(broker) ? broker : ALL_BROKERS;
  const ofDesk = <T extends { broker: string; symbol: string }>(items: T[]): T[] =>
    items.filter(item => (selectedBroker === ALL_BROKERS || item.broker === selectedBroker) && inVariant(variant, item.symbol));
  const signals = ofDesk(visibleSignals);
  const trades = ofDesk(visibleTrades);
  const { fromHour } = variant;
  const filter = { fromHour, tps: strategy.settings, pause: { from: strategy.settings.pauseFrom, to: strategy.settings.pauseTo } };
  const days = isSwing ? swingDayTotals(trades) : dayTotals({ days: data.days, signals }, filter);
  const pairs = isSwing ? swingPairTotals(trades) : pairTotals({ days: data.days, signals }, filter);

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

  const caption = `${shortDay(range.from)} – ${shortDay(range.to)} · ${selectedBroker ? selectedBroker.toUpperCase() : 'All'}${isSwing ? '' : ` · ${hourLabel(fromHour)}`}`;
  const showBroker = selectedBroker === ALL_BROKERS && brokers.length > 1;

  const body = (() => {
    if (range.from > range.to) return <Hint tone="error">From day must not be after To day.</Hint>;
    if (loading) return <Loading />;
    if (error) return <Hint tone="error">Could not load the stats.</Hint>;
    if (days.length === 0) return <EmptyState>{isSwing ? 'No swing trade closed in this range.' : 'No stored days in this range.'}</EmptyState>;
    if (isSwing) {
      return (
        <>
          <StatsSummary summary={summaryOf(days)} extra={<ExitsTile shares={exitShares(trades)} />} />
          {view === 'day'
            ? <DayRChart days={days} title="R per day · day the trade closed" />
            : <PairRChart pairs={pairs} showBroker={showBroker} title="R per pair · closed trades in the range, best to worst" />}
        </>
      );
    }
    return (
      <>
        <StatsSummary summary={summaryOf(days)} />
        {view === 'day' ? <DayRChart days={days} /> : <PairRChart pairs={pairs} showBroker={showBroker} />}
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
