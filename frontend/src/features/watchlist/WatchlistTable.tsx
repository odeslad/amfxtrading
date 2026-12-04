import { Link } from 'react-router-dom';
import { Badge, EmptyState, Loading, Table, type TableColumn } from '../../shared/ui';
import type { WatchlistRow } from './useWatchlist';
import styles from './WatchlistTable.module.css';

interface WatchlistTableProps {
  rows: WatchlistRow[];
  loading: boolean;
}

const pips = (value: number): string => `${value > 0 ? '+' : ''}${value.toFixed(1)} p`;
const chartLink = (row: WatchlistRow): string =>
  `/chart?${new URLSearchParams({ broker: row.broker, symbol: row.symbol, timeframe: 'M5' }).toString()}`;
const rowKey = (row: WatchlistRow): string => `${row.broker}|${row.symbol}`;

// Against the trend first, then the closest to crossing.
const byReadiness = (a: WatchlistRow, b: WatchlistRow): number =>
  (a.m5 === b.m5 ? 0 : a.m5 === 'against' ? -1 : 1) || Math.abs(a.m5GapPips) - Math.abs(b.m5GapPips);

const sideClass = (row: WatchlistRow): string => (row.direction === 'buy' ? styles.buy : styles.sell);

function M5Badge({ row }: { row: WatchlistRow }) {
  return row.m5 === 'against' ? <Badge tone="gold">against</Badge> : <Badge tone="green">in favour</Badge>;
}

const COLUMNS: TableColumn<WatchlistRow>[] = [
  { key: 'broker', label: 'Broker', render: row => <span className={styles.muted}>{row.broker.toUpperCase()}</span> },
  { key: 'symbol', label: 'Pair', mono: true, render: row => <Link className={styles.pair} to={chartLink(row)}>{row.symbol}</Link> },
  { key: 'side', label: 'Side', mono: true, render: row => <span className={sideClass(row)}>{row.direction.toUpperCase()}</span> },
  { key: 'h1Fast', label: 'H1 EMA 24', align: 'right', mono: true, render: row => pips(row.h1FastPips) },
  { key: 'h1Slow', label: 'H1 EMA 48', align: 'right', mono: true, render: row => pips(row.h1SlowPips) },
  { key: 'm5Gap', label: 'M5 12 / 24', align: 'right', mono: true, render: row => pips(row.m5GapPips) },
  { key: 'm5', label: 'M5', align: 'center', render: row => <M5Badge row={row} /> },
  { key: 'signals', label: 'Signals', align: 'right', mono: true, render: row => row.signals },
];

function WatchCard({ row }: { row: WatchlistRow }) {
  return (
    <Link className={styles.card} to={chartLink(row)}>
      <div className={styles.cardTop}>
        <span className={styles.cardPair}>{row.symbol} <span className={sideClass(row)}>{row.direction.toUpperCase()}</span></span>
        <M5Badge row={row} />
      </div>
      <div className={styles.cardMeta}>{row.broker.toUpperCase()} · {row.signals} {row.signals === 1 ? 'signal' : 'signals'}</div>
      <div className={styles.cardFields}>
        <div><div className={styles.fieldLabel}>H1 EMA 24</div><div className={styles.fieldValue}>{pips(row.h1FastPips)}</div></div>
        <div><div className={styles.fieldLabel}>H1 EMA 48</div><div className={styles.fieldValue}>{pips(row.h1SlowPips)}</div></div>
        <div><div className={styles.fieldLabel}>M5 12 / 24</div><div className={styles.fieldValue}>{pips(row.m5GapPips)}</div></div>
      </div>
    </Link>
  );
}

export function WatchlistTable({ rows, loading }: WatchlistTableProps) {
  if (loading) return <Loading />;
  const sorted = [...rows].sort(byReadiness);
  return (
    <>
      <p className={styles.note}>Day from 23:00 · {rows.length} {rows.length === 1 ? 'pair' : 'pairs'} · live</p>
      <Table
        columns={COLUMNS}
        rows={sorted}
        rowKey={rowKey}
        renderCard={row => <WatchCard row={row} />}
        empty={(
          <EmptyState>
            <span className={styles.emptyTitle}>No pair on the watchlist yet today</span>
            <span className={styles.emptyText}>A pair joins when its price reaches the zone between the H1 EMA 24 and 48 while the M5 EMAs run against the H1 trend.</span>
          </EmptyState>
        )}
      />
    </>
  );
}
