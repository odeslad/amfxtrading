import type { ReactNode } from 'react';
import { IconButton, Table, type TableColumn } from '../../shared/ui';
import { IconCross } from '../../shared/ui/icons';
import type { NotebookTrade } from '../../lib/useNotebook';
import { tradeResult, tradeSide, tradeTime } from './tradeFormat';
import styles from './DayNote.module.css';

interface LinkedTradesProps {
  trades: NotebookTrade[];
  onRemove: (ticket: number) => void;
}

const toneClass = (positive: boolean): string => (positive ? styles.positive : styles.negative);

const COLUMNS: TableColumn<NotebookTrade>[] = [
  { key: 'broker', label: 'Broker', render: (trade) => trade.broker },
  { key: 'symbol', label: 'Symbol', mono: true, render: (trade) => trade.symbol },
  { key: 'type', label: 'Type', render: (trade) => <span className={toneClass(trade.type === 0)}>{tradeSide(trade)}</span> },
  { key: 'lots', label: 'Lots', mono: true, align: 'right', render: (trade) => trade.lots.toFixed(2) },
  { key: 'open', label: 'Open', mono: true, render: (trade) => tradeTime(trade.openTime) },
  { key: 'close', label: 'Close', mono: true, render: (trade) => tradeTime(trade.closeTime) },
  { key: 'result', label: 'Result', mono: true, align: 'right', render: (trade) => <span className={toneClass(trade.result >= 0)}>{tradeResult(trade)}</span> },
];

export function TradeSummary({ trade, end }: { trade: NotebookTrade; end?: ReactNode }) {
  return (
    <div className={styles.tradeCard}>
      <div className={styles.tradeCardMain}>
        <span className={styles.mono}>{trade.symbol} <span className={toneClass(trade.type === 0)}>{tradeSide(trade)}</span> {trade.lots.toFixed(2)}</span>
        <span className={styles.tradeCardSub}>{trade.broker} · {tradeTime(trade.openTime)} → {tradeTime(trade.closeTime)}</span>
      </div>
      <span className={`${styles.mono} ${toneClass(trade.result >= 0)}`}>{tradeResult(trade)}</span>
      {end}
    </div>
  );
}

export function LinkedTrades({ trades, onRemove }: LinkedTradesProps) {
  const removeButton = (trade: NotebookTrade) => (
    <IconButton variant="bare" size="sm" icon={<IconCross size={12} />} label={`Remove link to ${trade.symbol} ${trade.ticket}`} onClick={() => onRemove(trade.ticket)} />
  );
  return (
    <Table
      columns={COLUMNS}
      rows={trades}
      rowKey={(trade) => String(trade.ticket)}
      rowActions={removeButton}
      renderCard={(trade) => <TradeSummary trade={trade} end={removeButton(trade)} />}
    />
  );
}
