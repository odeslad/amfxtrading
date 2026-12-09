import { useState, type ReactNode } from 'react';
import { EmptyState, Hint, IsoDateInput, Loading, Segmented, Select, SidePanel } from '../../../shared/ui';
import { useMediaQuery } from '../../../lib/useMediaQuery';
import { DayRChart } from '../../watchlist/stats/DayRChart';
import { PairRChart } from '../../watchlist/stats/PairRChart';
import { DEFAULT_RANGE_DAYS, lastDays, shortDay } from '../../watchlist/stats/statsRange';
import { useEngineSettings } from '../useEngineSettings';
import { useStrategies } from '../../../lib/useStrategies';
import { engineFigures } from './engineStatsMath';
import { EngineStatsTiles } from './EngineStatsTiles';
import { useEngineStats } from './useEngineStats';
import styles from './EngineStats.module.css';

type StatsView = 'day' | 'pair';

const ALL_ACCOUNTS = '';
const VIEWS = [{ value: 'day' as const, label: 'By day' }, { value: 'pair' as const, label: 'By pair' }];

// Spec 083: what the engine made from its closed trades, next to what the list gave for the same signals.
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
  const tps = strategies?.[0]?.settings ?? { tpWithStrong: 0, tpWithNormal: 0, tpCounterNormal: 0, tpCounterStrong: 0 };
  const figures = engineFigures(data, tps);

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
    if (loading || !settings) return <Loading />;
    if (error) return <Hint tone="error">Could not load the engine stats.</Hint>;
    if (data.trades.length === 0) return <EmptyState>No closed engine trades in this range. They show here once the engine has traded and the trade is closed.</EmptyState>;
    return (
      <>
        <EngineStatsTiles figures={figures} />
        {view === 'day'
          ? <DayRChart days={figures.days} marks={figures.listDays} title="Engine R (bars) · list (tick)" />
          : <PairRChart pairs={figures.pairs} showBroker={account === ALL_ACCOUNTS && accounts.length > 1} />}
        <Hint>R of each trade = its result over the signal risk (signal price to stop). The list uses the strategy's current TP of each signal's case, so a TP changed in the range makes the gap approximate.</Hint>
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
