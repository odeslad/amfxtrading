import { Link } from 'react-router-dom';
import { D1_LABELS, type D1State } from '../strategies/tpCase';
import { Badge, EmptyState, IconButton, Loading, Table, type TableColumn, type TableSort } from '../../shared/ui';
import { IconBulletList } from '../../shared/ui/icons';
import { useLocalStorage } from '../../lib/useLocalStorage';
import type { WatchlistRow } from './useWatchlist';
import type { EmaPeriods } from '../../lib/useStrategies';
import { optionalPips, pips, riskText, rowKey, rText, turnedFrom } from './watchlistFormat';
import styles from './WatchlistTable.module.css';

interface WatchlistTableProps {
  rows: WatchlistRow[];
  loading: boolean;
  detailKey: string | null;
  onDetail: (row: WatchlistRow) => void;
  caption: string;   // the day and the hour the counts start from
  live: boolean;
  periods: EmaPeriods;
}

// 2R or more in green, 1R or more in gold.
const rClass = (r: number | null): string | undefined => (r === null ? undefined : r >= 2 ? styles.rStrong : r >= 1 ? styles.rFair : undefined);

// One signal in green, two in orange, three or more in red.
const signalsClass = (n: number): string | undefined => (n >= 3 ? styles.signalsMany : n === 2 ? styles.signalsTwo : n === 1 ? styles.signalsOne : undefined);

// How close the M5 EMAs are: under 1 pip green, 1 to 2 gold, over 2 red.
const gapClass = (gap: number): string => {
  const size = Math.abs(gap);
  return size < 1 ? styles.gapClose : size > 2 ? styles.gapFar : styles.gapMid;
};

function GapValue({ gap }: { gap: number }) {
  return <span className={gapClass(gap)}>{pips(gap)}</span>;
}

export function RValue({ r }: { r: number | null }) {
  return <span className={rClass(r)}>{rText(r)}</span>;
}

const chartLink = (row: WatchlistRow): string =>
  `/chart?${new URLSearchParams({ broker: row.broker, symbol: row.symbol, timeframe: 'M5' }).toString()}`;

interface DetailProps {
  detailKey: string | null;
  onDetail: (row: WatchlistRow) => void;
}

function DetailButton({ row, detailKey, onDetail }: DetailProps & { row: WatchlistRow }) {
  return (
    <IconButton
      icon={<IconBulletList size={12} />}
      label={`Signal detail of ${row.symbol}`}
      size="sm"
      tone={detailKey === rowKey(row) ? 'active' : 'neutral'}
      onClick={() => onDetail(row)}
    />
  );
}

// Against the trend first, then the closest to crossing.
const byReadiness = (a: WatchlistRow, b: WatchlistRow): number =>
  (a.m5 === b.m5 ? 0 : a.m5 === 'against' ? -1 : 1) || Math.abs(a.m5GapPips) - Math.abs(b.m5GapPips);

const sideClass = (row: WatchlistRow): string => (row.direction === 'buy' ? styles.buy : styles.sell);

const D1_CLASS: Record<D1State, string> = {
  strong_bull: styles.d1StrongBull, bull: styles.d1Bull, bear: styles.d1Bear, strong_bear: styles.d1StrongBear,
};
const D1_ORDER: Record<D1State, number> = { strong_bull: 4, bull: 3, bear: 2, strong_bear: 1 };

// Spec 095: the pair's daily trend, which picks each signal's TP with its side.
function D1Badge({ row }: { row: WatchlistRow }) {
  if (!row.d1State) return <span className={styles.muted}>—</span>;
  return <span className={`${styles.d1} ${D1_CLASS[row.d1State]}`}>{D1_LABELS[row.d1State]}</span>;
}

function M5Badge({ row }: { row: WatchlistRow }) {
  return row.m5 === 'against' ? <Badge tone="gold">against</Badge> : <Badge tone="green">in favour</Badge>;
}

// Values each sortable column orders by.
const SORT_VALUE: Record<string, (row: WatchlistRow) => string | number> = {
  broker: row => row.broker,
  symbol: row => row.symbol,
  side: row => row.direction,
  d1: row => (row.d1State ? D1_ORDER[row.d1State] : 0),
  h1Fast: row => row.h1FastPips,
  h1Slow: row => row.h1SlowPips,
  m5Gap: row => row.m5GapPips,
  m5: row => row.m5,
  signals: row => row.signals,
  r: row => row.r ?? Number.NEGATIVE_INFINITY,
  risk: row => row.riskPips ?? Number.NEGATIVE_INFINITY,
  result: row => row.resultPips ?? Number.NEGATIVE_INFINITY,
  mfe: row => row.mfeR ?? Number.NEGATIVE_INFINITY,
  mfePips: row => row.mfePips ?? Number.NEGATIVE_INFINITY,
  dayR: row => row.dayR ?? Number.NEGATIVE_INFINITY,
};

function byColumn(sort: TableSort): (a: WatchlistRow, b: WatchlistRow) => number {
  const value = SORT_VALUE[sort.key];
  const sign = sort.direction === 'asc' ? 1 : -1;
  return (a, b) => {
    const va = value(a), vb = value(b);
    const order = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb));
    return sign * order || byReadiness(a, b);
  };
}

const columnsOf = (detail: DetailProps, p: EmaPeriods): TableColumn<WatchlistRow>[] => [
  { key: 'broker', sortable: true, label: 'Broker', render: row => <span className={styles.muted}>{row.broker.toUpperCase()}</span> },
  { key: 'symbol', sortable: true, label: 'Pair', mono: true, render: row => <span className={styles.pairCell}><DetailButton row={row} {...detail} /><Link className={styles.pair} to={chartLink(row)}>{row.symbol}</Link><ActiveMark row={row} /></span> },
  { key: 'side', sortable: true, label: 'Side', mono: true, render: row => <span><span className={sideClass(row)}>{row.direction.toUpperCase()}</span><TurnMark row={row} /></span> },
  { key: 'd1', sortable: true, label: 'D1', render: row => <D1Badge row={row} /> },
  { key: 'h1Fast', sortable: true, label: `H1 EMA ${p.h1Fast}`, align: 'right', mono: true, render: row => pips(row.h1FastPips) },
  { key: 'h1Slow', sortable: true, label: `H1 EMA ${p.h1Slow}`, align: 'right', mono: true, render: row => pips(row.h1SlowPips) },
  { key: 'm5Gap', sortable: true, label: `M5 ${p.m5Fast} / ${p.m5Slow}`, align: 'right', mono: true, render: row => <GapValue gap={row.m5GapPips} /> },
  { key: 'm5', sortable: true, label: 'M5', align: 'center', render: row => <M5Badge row={row} /> },
  { key: 'signals', sortable: true, label: 'Signals', align: 'right', mono: true, render: row => <span className={signalsClass(row.signals)}>{row.signals}</span> },
  { key: 'r', sortable: true, label: 'R', align: 'right', mono: true, render: row => <RValue r={row.r} /> },
  { key: 'risk', sortable: true, label: 'Risk', align: 'right', mono: true, render: row => riskText(row.riskPips) },
  { key: 'result', sortable: true, label: 'Pips', align: 'right', mono: true, render: row => optionalPips(row.resultPips) },
  { key: 'mfe', sortable: true, label: 'MFE', align: 'right', mono: true, render: row => <RValue r={row.mfeR} /> },
  { key: 'mfePips', sortable: true, label: 'MFE pips', align: 'right', mono: true, render: row => optionalPips(row.mfePips) },
  { key: 'dayR', sortable: true, label: 'Day R', align: 'right', mono: true, render: row => <RValue r={row.dayR} /> },
];

function TurnMark({ row }: { row: WatchlistRow }) {
  const from = turnedFrom(row);
  if (!from) return null;
  const text = `H1 trend turned today: earlier signals were ${from.toUpperCase()}`;
  return <span className={styles.turnMark} role="img" aria-label={text} title={text}>↻</span>;
}

function ActiveMark({ row }: { row: WatchlistRow }) {
  if (!row.active) return null;
  const buy = row.direction === 'buy';
  return <span className={`${styles.activeArrow} ${buy ? styles.buy : styles.sell}`} role="img" aria-label={`Entry active · ${buy ? 'buy' : 'sell'}`}>{buy ? '▲' : '▼'}</span>;
}

function WatchCard({ row, periods: p, ...detail }: DetailProps & { row: WatchlistRow; periods: EmaPeriods }) {
  return (
    <div className={`${styles.cardWrap} ${row.active ? styles.cardActive : ''}`}>
      <Link className={styles.card} to={chartLink(row)}>
      <div className={styles.cardTop}>
        <span className={styles.cardPair}>{row.symbol} <span className={sideClass(row)}>{row.direction.toUpperCase()}</span><TurnMark row={row} /> <ActiveMark row={row} /></span>
        <M5Badge row={row} />
      </div>
      <div className={styles.cardMeta}>{row.broker.toUpperCase()} · <D1Badge row={row} /> · <span className={signalsClass(row.signals)}>{row.signals}</span> {row.signals === 1 ? 'signal' : 'signals'}</div>
      <div className={styles.cardFields}>
        <div><div className={styles.fieldLabel}>H1 EMA {p.h1Fast}</div><div className={styles.fieldValue}>{pips(row.h1FastPips)}</div></div>
        <div><div className={styles.fieldLabel}>H1 EMA {p.h1Slow}</div><div className={styles.fieldValue}>{pips(row.h1SlowPips)}</div></div>
        <div><div className={styles.fieldLabel}>M5 {p.m5Fast} / {p.m5Slow}</div><div className={styles.fieldValue}><GapValue gap={row.m5GapPips} /></div></div>
        <div><div className={styles.fieldLabel}>MFE</div><div className={styles.fieldValue}><RValue r={row.mfeR} /> · {optionalPips(row.mfePips)}</div></div>
        <div><div className={styles.fieldLabel}>Day R</div><div className={styles.fieldValue}><RValue r={row.dayR} /></div></div>
        <div><div className={styles.fieldLabel}>R</div><div className={styles.fieldValue}><RValue r={row.r} /> · {optionalPips(row.resultPips)}</div></div>
      </div>
      </Link>
      <span className={styles.cardDetail}><DetailButton row={row} {...detail} /></span>
    </div>
  );
}

export function WatchlistTable({ rows, loading, detailKey, onDetail, caption, live, periods }: WatchlistTableProps) {
  const [sort, setSort] = useLocalStorage<TableSort | null>('watchlist.sort', null);
  if (loading) return <Loading />;

  const sorted = [...rows].sort(sort && SORT_VALUE[sort.key] ? byColumn(sort) : byReadiness);
  // A new column sorts ascending; the same column flips, then goes back to the default order.
  const changeSort = (key: string) => setSort(current =>
    current?.key !== key ? { key, direction: 'asc' } : current.direction === 'asc' ? { key, direction: 'desc' } : null);
  return (
    <>
      <p className={styles.note}>{caption} · {rows.length} {rows.length === 1 ? 'pair' : 'pairs'} · {live ? 'live' : 'at 23:00 close'}</p>
      <Table
        columns={columnsOf({ detailKey, onDetail }, periods)}
        rows={sorted}
        rowKey={rowKey}
        rowTone={row => (row.active ? 'alert' : undefined)}
        sort={sort ?? undefined}
        onSort={changeSort}
        renderCard={row => <WatchCard row={row} periods={periods} detailKey={detailKey} onDetail={onDetail} />}
        empty={(
          <EmptyState>
            <span className={styles.emptyTitle}>{live ? 'No pair on the watchlist yet today' : 'No pair on the watchlist that day'}</span>
            <span className={styles.emptyText}>A pair joins when its price reaches the zone between the H1 EMA {periods.h1Fast} and {periods.h1Slow} while the M5 EMAs run against the H1 trend.</span>
          </EmptyState>
        )}
      />
    </>
  );
}
