import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { IsoDateInput, Select, Tabs, type TabItem } from '../../shared/ui';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { isBrokerVisible, isSymbolVisible, useVisibility } from '../../lib/visibility';
import { useLocalStorage } from '../../lib/useLocalStorage';
import { useWatchlist } from './useWatchlist';
import { WatchlistTable } from './WatchlistTable';
import { crossedFrom, DAY_START_HOUR, FROM_HOURS, hourLabel, rowKey, TARGETS, withTarget } from './watchlistFormat';
import type { WatchlistRow } from './useWatchlist';
import { WatchlistPairsFilter, type PairsOff } from './WatchlistPairsFilter';
import { SignalDetailPanel } from './SignalDetailPanel';
import { brokerToday, type DetailQuery } from './useSignalDetail';
import { WatchlistStats } from './stats/WatchlistStats';
import { sameSymbol } from '../journal/utils/position';
import styles from './WatchlistPage.module.css';

type WatchlistTab = 'watchlist' | 'stats';

const TABS: TabItem<WatchlistTab>[] = [
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'stats', label: 'Stats' },
];

const ALL_BROKERS = '';

// The row counting only the signals from the chosen hour, each closed at the target if it reached it.
function rowFrom(row: WatchlistRow, hour: number, target: number): WatchlistRow {
  if (hour === DAY_START_HOUR && target === 0) return row;
  const kept = row.daySignals.filter(s => crossedFrom(s.crossAt, hour));
  const dayR = kept.length === 0 ? null : Math.round(kept.reduce((sum, s) => sum + (withTarget(s.r, s.mfeR, target) ?? 0), 0) * 100) / 100;
  if (hour === DAY_START_HOUR) return { ...row, dayR: row.daySignals.length === 0 ? row.dayR : dayR };
  if (kept.length > 0) return { ...row, signals: kept.length, dayR };
  return { ...row, signals: 0, r: null, riskPips: null, resultPips: null, mfeR: null, mfePips: null, dayR: null };
}

const isPairOff = (pairsOff: PairsOff, row: WatchlistRow): boolean =>
  (pairsOff[row.broker] ?? []).some(pair => sameSymbol(pair, row.symbol));

// Each broker's active pairs (Visibility), or the pairs in its rows when its EA lists none.
function pairsOfBrokers(rows: WatchlistRow[], active: Record<string, string[]>): Record<string, string[]> {
  const pairs: Record<string, string[]> = {};
  for (const row of rows) {
    if (pairs[row.broker]) continue;
    pairs[row.broker] = active[row.broker] ?? [...new Set(rows.filter(r => r.broker === row.broker).map(r => r.symbol))];
  }
  return pairs;
}

// Spec 073: the Watchlist section; Schemas lives in Desk. The broker filter sits
// in the tab bar, as in Stats.
export function WatchlistPage() {
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab');
  const tab: WatchlistTab = tabParam === 'stats' ? tabParam : 'watchlist';
  const [day, setDay] = useState(brokerToday);
  const live = day === brokerToday();
  const { rows, loading } = useWatchlist(day, live);
  const split = useMediaQuery('(min-width: 769px)');
  const visibility = useVisibility();
  const [broker, setBroker] = useLocalStorage('watchlist.broker', ALL_BROKERS);
  const [detail, setDetail] = useState<DetailQuery | null>(null);
  const [target, setTarget] = useLocalStorage('watchlist.target', 0);
  const [fromHour, setFromHour] = useLocalStorage('watchlist.from', DAY_START_HOUR);
  const [pairsOff, setPairsOff] = useLocalStorage<PairsOff>('watchlist.pairsOff', {});

  const visible = rows.filter(row => isBrokerVisible(visibility, row.broker) && isSymbolVisible(visibility, row.broker, row.symbol));
  const brokers = [...new Set(visible.map(row => row.broker))].sort((a, b) => a.localeCompare(b));
  const selected = brokers.includes(broker) ? broker : ALL_BROKERS;
  const filtered = selected === ALL_BROKERS ? visible : visible.filter(row => row.broker === selected);
  const pairsByBroker = pairsOfBrokers(filtered, visibility.activeSymbols);
  const shown = filtered.filter(row => !isPairOff(pairsOff, row)).map(row => rowFrom(row, fromHour, target));
  const totalR = Math.round(shown.reduce((sum, row) => sum + (row.dayR ?? 0), 0) * 100) / 100;

  const selectTab = (next: WatchlistTab) => setParams(next === 'watchlist' ? {} : { tab: next }, { replace: true });

  const brokerFilter = tab === 'watchlist' && (
    <div className={styles.filters}>
    <label className={styles.field}>
      <span className={styles.label}>Day</span>
      <IsoDateInput size="sm" value={day} onChange={next => next && setDay(next)} aria-label="Day" />
    </label>
    <span className={styles.total}>
      <span className={styles.label}>Total</span>
      <span className={totalR > 0 ? styles.up : totalR < 0 ? styles.down : undefined}>{totalR > 0 ? '+' : ''}{totalR.toFixed(2)}R</span>
    </span>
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
    <label className={styles.field}>
      <span className={styles.label}>Broker</span>
      <Select size="sm" value={selected} onChange={e => setBroker(e.target.value)}>
        <option value={ALL_BROKERS}>All</option>
        {brokers.map(b => <option key={b} value={b}>{b.toUpperCase()}</option>)}
      </Select>
    </label>
    <WatchlistPairsFilter pairsByBroker={pairsByBroker} pairsOff={pairsOff} onChange={setPairsOff} />
    </div>
  );

  if (tabParam === 'schemas') return <Navigate to="/desk/schemas" replace />;

  const [, month, date] = day.split('-');
  const caption = `Day ${date}/${month} from ${hourLabel(fromHour)}`;
  const splitView = split && detail !== null;

  return (
    <div className={`${styles.page} ${splitView ? styles.split : ''}`}>
      <Tabs tabs={TABS} active={tab} onChange={selectTab} label="Watchlist" actions={brokerFilter || undefined} />
      {tab === 'watchlist' ? (
        <>
          <div className={splitView ? styles.listPane : undefined}>
          <WatchlistTable
            rows={shown}
            loading={loading}
            detailKey={detail ? rowKey(detail) : null}
            caption={caption}
            live={live}
            onDetail={row => setDetail({ broker: row.broker, symbol: row.symbol, day })}
          />
          </div>
          {detail && (
            <div className={splitView ? styles.detailPane : undefined}>
              <SignalDetailPanel query={detail} target={target} fromHour={fromHour} onChange={setDetail} onClose={() => setDetail(null)} />
            </div>
          )}
        </>
      ) : <WatchlistStats />}
    </div>
  );
}
