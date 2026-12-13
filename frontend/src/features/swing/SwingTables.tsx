import { useState, type ReactNode } from 'react';
import { EmptyState, IconButton, Loading, Pager, StatusDot, Table, type TableColumn } from '../../shared/ui';
import { IconBulletList } from '../../shared/ui/icons';
import { targetLabel } from '../engine/engineOptions';
import { rText } from '../watchlist/watchlistFormat';
import { brokerToday } from '../watchlist/useSignalDetail';
import { CLOSED_MONTHS, type SwingExit, type SwingTrade } from './useSwingTrades';
import { dayText, daysBetween, maeText, mfeText, priceText, stampText } from './swingFormat';
import { tradeKey } from './swingChartMath';
import styles from './SwingTables.module.css';

interface SwingTablesProps {
  open: SwingTrade[];
  closed: SwingTrade[];
  loading: boolean;
  detailKey: string | null;
  onDetail: (trade: SwingTrade) => void;
}

type DetailProps = Pick<SwingTablesProps, 'detailKey' | 'onDetail'>;

function DetailButton({ trade, detailKey, onDetail }: DetailProps & { trade: SwingTrade }) {
  return (
    <IconButton
      icon={<IconBulletList size={12} />}
      label={`H1 chart of the ${trade.symbol} trade`}
      size="sm"
      tone={detailKey === tradeKey(trade) ? 'active' : 'neutral'}
      onClick={() => onDetail(trade)}
    />
  );
}

const EXIT_CLASS: Record<SwingExit, string> = { stop: styles.down, tp: styles.up, ema: styles.exitEma };

const CLOSED_PAGE_SIZE = 50;

const rowKey = (trade: SwingTrade): string => String(trade.id);
const newestFirst = (at: (trade: SwingTrade) => string | null) => (a: SwingTrade, b: SwingTrade): number =>
  Date.parse(at(b) ?? '') - Date.parse(at(a) ?? '') || a.symbol.localeCompare(b.symbol) || a.broker.localeCompare(b.broker);

function Side({ trade }: { trade: SwingTrade }) {
  return <span className={trade.direction === 'buy' ? styles.up : styles.down}>{trade.direction.toUpperCase()}</span>;
}

function SignedR({ r }: { r: number | null }) {
  return <span className={r === null || r === 0 ? undefined : r > 0 ? styles.up : styles.down}>{rText(r)}</span>;
}

function Exit({ trade }: { trade: SwingTrade }) {
  if (!trade.exitReason) return null;
  return <span className={EXIT_CLASS[trade.exitReason]}>{trade.exitReason.toUpperCase()}</span>;
}

const sharedColumns = (detail: DetailProps): TableColumn<SwingTrade>[] => [
  { key: 'symbol', label: 'Pair', mono: true, render: t => <span className={styles.pairCell}><DetailButton trade={t} {...detail} />{t.symbol}</span> },
  { key: 'broker', label: 'Broker', render: t => <span className={styles.muted}>{t.broker.toUpperCase()}</span> },
  { key: 'side', label: 'Side', mono: true, render: t => <Side trade={t} /> },
  { key: 'd1', label: 'D1', mono: true, render: t => t.d1Case },
  { key: 'entryAt', label: 'Entry at', mono: true, render: t => stampText(t.entryAt) },
];

const openColumns = (detail: DetailProps, today: string): TableColumn<SwingTrade>[] => [
  ...sharedColumns(detail),
  { key: 'entry', label: 'Entry', align: 'right', mono: true, render: t => priceText(t.symbol, t.entryPrice) },
  { key: 'stop', label: 'Stop', align: 'right', mono: true, render: t => priceText(t.symbol, t.stop) },
  { key: 'tp', label: 'TP', align: 'right', mono: true, render: t => targetLabel(t.tp) },
  { key: 'r', label: 'R now', align: 'right', mono: true, render: t => <SignedR r={t.r} /> },
  { key: 'mfe', label: 'MFE', align: 'right', mono: true, render: t => mfeText(t.mfeR) },
  { key: 'days', label: 'Days', align: 'right', mono: true, render: t => daysBetween(t.entryAt, today) },
  { key: 'mae', label: 'MAE', align: 'right', mono: true, render: t => maeText(t.maeR) },
];

const closedColumns = (detail: DetailProps): TableColumn<SwingTrade>[] => [
  ...sharedColumns(detail),
  { key: 'exitAt', label: 'Exit at', mono: true, render: t => (t.exitAt ? stampText(t.exitAt) : '—') },
  { key: 'exit', label: 'Exit', mono: true, render: t => <Exit trade={t} /> },
  { key: 'r', label: 'R', align: 'right', mono: true, render: t => <SignedR r={t.r} /> },
  { key: 'mfe', label: 'MFE', align: 'right', mono: true, render: t => mfeText(t.mfeR) },
  { key: 'mae', label: 'MAE', align: 'right', mono: true, render: t => maeText(t.maeR) },
];

function SwingCard({ trade, today, ...detail }: DetailProps & { trade: SwingTrade; today: string }) {
  const days = daysBetween(trade.entryAt, trade.exitAt ?? today);
  return (
    <div className={styles.card}>
      <div className={styles.cardTop}>
        <span className={styles.cardPair}>{trade.symbol}</span>
        <span className={styles.cardBroker}>{trade.broker.toUpperCase()}</span>
        <Side trade={trade} />
        {trade.exitAt
          ? <span><Exit trade={trade} /> <span className={styles.muted}>{dayText(trade.exitAt)}</span></span>
          : <span className={styles.muted}>{trade.d1Case}</span>}
        <span className={styles.cardR}><SignedR r={trade.r} /></span>
      </div>
      <div><span className={styles.fieldLabel}>Entry</span>{priceText(trade.symbol, trade.entryPrice)}</div>
      <div><span className={styles.fieldLabel}>Stop</span>{priceText(trade.symbol, trade.stop)}</div>
      <div><span className={styles.fieldLabel}>MFE · MAE · Days</span>{mfeText(trade.mfeR)} · {maeText(trade.maeR)} · {days}</div>
      <span className={styles.cardDetail}><DetailButton trade={trade} {...detail} /></span>
    </div>
  );
}

function TradesSection({ title, mark, children }: { title: string; mark?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className={styles.heading}>
        <h2 className={styles.title}>{title}</h2>
        {mark}
      </div>
      {children}
    </section>
  );
}

// Spec 100: the swing watchlist, the open trades with their live R and the ones closed lately.
export function SwingTables({ open, closed, loading, detailKey, onDetail }: SwingTablesProps) {
  const [page, setPage] = useState(1);
  if (loading) return <Loading />;
  const today = brokerToday();
  const detail: DetailProps = { detailKey, onDetail };
  const renderCard = (trade: SwingTrade) => <SwingCard trade={trade} today={today} {...detail} />;
  const rowTone = (trade: SwingTrade) => (detailKey === tradeKey(trade) ? 'selected' as const : undefined);
  const closedSorted = [...closed].sort(newestFirst(t => t.exitAt));
  const pages = Math.max(1, Math.ceil(closedSorted.length / CLOSED_PAGE_SIZE));
  const current = Math.min(page, pages);
  const first = (current - 1) * CLOSED_PAGE_SIZE;
  const closedPage = closedSorted.slice(first, first + CLOSED_PAGE_SIZE);

  return (
    <div className={styles.tables}>
      <TradesSection
        title={`Open · ${open.length}`}
        mark={<span className={styles.live}><StatusDot state="ok" /> live</span>}
      >
        <Table
          columns={openColumns(detail, today)}
          rows={[...open].sort(newestFirst(t => t.entryAt))}
          rowKey={rowKey}
          rowTone={rowTone}
          renderCard={renderCard}
          empty={<EmptyState>No open swing trade on these pairs.</EmptyState>}
        />
      </TradesSection>
      <TradesSection title={`Closed · last ${CLOSED_MONTHS} months · ${closed.length}`}>
        <Table
          columns={closedColumns(detail)}
          rows={closedPage}
          rowKey={rowKey}
          rowTone={rowTone}
          renderCard={renderCard}
          empty={<EmptyState>No swing trade closed in the last {CLOSED_MONTHS} months on these pairs.</EmptyState>}
        />
        {pages > 1 && (
          <Pager page={current} pages={pages} onChange={setPage} info={`${first + 1}–${first + closedPage.length} of ${closedSorted.length}`} />
        )}
      </TradesSection>
    </div>
  );
}
