import { useState, type ReactNode } from 'react';
import { EmptyState, Hint, IsoDateInput, Loading, Segmented, Select, SidePanel } from '../../../shared/ui';
import { useMediaQuery } from '../../../lib/useMediaQuery';
import { DayRChart } from '../../watchlist/stats/DayRChart';
import { PairRChart } from '../../watchlist/stats/PairRChart';
import { DEFAULT_RANGE_DAYS, lastDays, shortDay } from '../../watchlist/stats/statsRange';
import { deskFilter, ofDesk } from '../../watchlist/stats/statsMath';
import { useWatchlistStats } from '../../watchlist/stats/useWatchlistStats';
import { useEngineSettings } from '../useEngineSettings';
import { SWING_ID, useStrategies } from '../../../lib/useStrategies';
import { engineFigures, type ListDesk } from './engineStatsMath';
import { EngineStatsTiles } from './EngineStatsTiles';
import { useEngineStats } from './useEngineStats';
import styles from './EngineStats.module.css';

type StatsView = 'day' | 'pair';

const ALL_ACCOUNTS = '';
const VIEWS = [{ value: 'day' as const, label: 'By day' }, { value: 'pair' as const, label: 'By pair' }];

// Spec 083: what the engine made from its closed trades. Spec 102: next to what the watchlist gave
// for each account's broker and variant, the figure of the Watchlist stats.
export function EngineStats() {
  const desktop = useMediaQuery('(min-width: 769px)');
  const { settings } = useEngineSettings();
  const { strategies } = useStrategies();
  const [range, setRange] = useState(() => lastDays(DEFAULT_RANGE_DAYS));
  const [account, setAccount] = useState(ALL_ACCOUNTS);
  const [view, setView] = useState<StatsView>('day');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { data, loading, error } = useEngineStats(range, account);

  const accounts = settings?.accounts ?? [];
  const strategy = strategies?.find(s => s.id !== SWING_ID) ?? null;
  const list = useWatchlistStats(range, strategy !== null && strategy.recompute !== null);
  // "All" counts the accounts the engine is on for, and those that traded in the range.
  const inView = accounts.filter(a => (account === ALL_ACCOUNTS ? a.on || data.trades.some(t => t.broker === a.broker) : a.broker === account));
  const desks: ListDesk[] = strategy === null ? [] : inView.flatMap(a => {
    const variant = strategy.variants.find(v => v.accounts.includes(a.broker));
    return variant ? [{ signals: ofDesk(list.data.signals, a.broker, variant), filter: deskFilter(strategy.settings, variant) }] : [];
  });
  const figures = engineFigures(data, desks);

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
        <span className={styles.label}>Account</span>
        <Select size="sm" value={account} onChange={e => setAccount(e.target.value)}>
          <option value={ALL_ACCOUNTS}>All</option>
          {accounts.map(a => <option key={a.broker} value={a.broker}>{a.broker.toUpperCase()}</option>)}
        </Select>
      </label>
    </div>
  );

  const caption = `${shortDay(range.from)} – ${shortDay(range.to)} · ${account ? account.toUpperCase() : 'All'}`;

  const body = (() => {
    if (range.from > range.to) return <Hint tone="error">From day must not be after To day.</Hint>;
    if (loading || list.loading || !settings || !strategies) return <Loading />;
    if (error || list.error) return <Hint tone="error">Could not load the engine stats.</Hint>;
    if (data.trades.length === 0 && figures.list.trades === 0) return <EmptyState>No closed engine trades and no watchlist signals in this range.</EmptyState>;
    return (
      <>
        <EngineStatsTiles figures={figures} />
        {view === 'day'
          ? <DayRChart days={figures.days} marks={figures.listDays} title="Engine R (bars) · list (tick)" />
          : <PairRChart pairs={figures.pairs} showBroker={account === ALL_ACCOUNTS && accounts.length > 1} />}
        <Hint>R of each trade = its result over the signal risk (signal price to stop). List is the watchlist's result for the account's variant (its pairs and From hour, the strategy's pause and current TPs), the figure of the Watchlist stats: it counts every signal of the list, also those the engine did not trade.</Hint>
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
          <SidePanel open={filtersOpen} title="Engine stats filters" onClose={() => setFiltersOpen(false)}>
            <div className={styles.sheet}>{filters}</div>
          </SidePanel>
        </>
      )}
      {body}
    </div>
  );
}
