import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Select, Tabs, type TabItem } from '../../shared/ui';
import { isBrokerVisible, isSymbolVisible, useVisibility } from '../../lib/visibility';
import { useLocalStorage } from '../../lib/useLocalStorage';
import { BookPage } from '../book/BookPage';
import { useWatchlist } from './useWatchlist';
import { WatchlistTable } from './WatchlistTable';
import { rowKey, TARGETS, withTarget } from './watchlistFormat';
import type { WatchlistRow } from './useWatchlist';
import { SignalDetailPanel } from './SignalDetailPanel';
import { brokerToday, type DetailQuery } from './useSignalDetail';
import styles from './WatchlistPage.module.css';

type WatchlistTab = 'watchlist' | 'schemas';

const TABS: TabItem<WatchlistTab>[] = [
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'schemas', label: 'Schemas' },
];

const ALL_BROKERS = '';

const dayRAt = (row: WatchlistRow, target: number): number | null => {
  if (target === 0 || row.daySignals.length === 0) return row.dayR;
  return Math.round(row.daySignals.reduce((sum, s) => sum + (withTarget(s.r, s.mfeR, target) ?? 0), 0) * 100) / 100;
};

// Spec 073: the Watchlist section; Schemas keeps the book as it was. The broker filter sits
// in the tab bar, as in Stats.
export function WatchlistPage() {
  const [params, setParams] = useSearchParams();
  const tab: WatchlistTab = params.get('tab') === 'schemas' ? 'schemas' : 'watchlist';
  const { rows, loading } = useWatchlist();
  const visibility = useVisibility();
  const [broker, setBroker] = useLocalStorage('watchlist.broker', ALL_BROKERS);
  const [detail, setDetail] = useState<DetailQuery | null>(null);
  const [target, setTarget] = useLocalStorage('watchlist.target', 0);

  const visible = rows.filter(row => isBrokerVisible(visibility, row.broker) && isSymbolVisible(visibility, row.broker, row.symbol));
  const brokers = [...new Set(visible.map(row => row.broker))].sort((a, b) => a.localeCompare(b));
  const selected = brokers.includes(broker) ? broker : ALL_BROKERS;
  const filtered = selected === ALL_BROKERS ? visible : visible.filter(row => row.broker === selected);
  const shown = filtered.map(row => ({ ...row, dayR: dayRAt(row, target) }));
  const totalR = Math.round(shown.reduce((sum, row) => sum + (row.dayR ?? 0), 0) * 100) / 100;

  const selectTab = (next: WatchlistTab) => setParams(next === 'schemas' ? { tab: 'schemas' } : {}, { replace: true });

  const brokerFilter = tab === 'watchlist' && (
    <div className={styles.filters}>
    <span className={styles.total}>
      <span className={styles.label}>Total</span>
      <span className={totalR > 0 ? styles.up : totalR < 0 ? styles.down : undefined}>{totalR > 0 ? '+' : ''}{totalR.toFixed(2)}R</span>
    </span>
    <label className={styles.field}>
      <span className={styles.label}>Target</span>
      <Select size="sm" value={String(target)} onChange={e => setTarget(Number(e.target.value))}>
        {TARGETS.map(t => <option key={t} value={t}>{t === 0 ? 'Off' : `${t}R`}</option>)}
      </Select>
    </label>
    <label className={styles.field}>
      <span className={styles.label}>Broker</span>
      <Select size="sm" value={selected} onChange={e => setBroker(e.target.value)}>
        <option value={ALL_BROKERS}>All</option>
        {brokers.map(b => <option key={b} value={b}>{b.toUpperCase()}</option>)}
      </Select>
    </label>
    </div>
  );

  return (
    <div className={styles.page}>
      <Tabs tabs={TABS} active={tab} onChange={selectTab} label="Watchlist" actions={brokerFilter || undefined} />
      {tab === 'watchlist' ? (
        <>
          <WatchlistTable
            rows={shown}
            loading={loading}
            detailKey={detail ? rowKey(detail) : null}
            onDetail={row => setDetail({ broker: row.broker, symbol: row.symbol, day: brokerToday() })}
          />
          {detail && <SignalDetailPanel query={detail} target={target} onChange={setDetail} onClose={() => setDetail(null)} />}
        </>
      ) : <BookPage />}
    </div>
  );
}
