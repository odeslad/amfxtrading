import { type Position, type PnlMode, fmt, fmtPnlMode, calcPnl, currentQuote, fmtLocalTime, currencySymbol } from './utils/position';
import { useSwipeActions } from './utils/useSwipeActions';
import { ColorBadge } from './ColorBadge';
import { PinToggle } from './PinToggle';
import { EngineMark, GroupStar } from '../../shared/ui';
import { isEngineMagic } from '../../lib/engineSource';
import styles from './PositionCard.module.css';

interface PositionCardProps {
  position: Position;
  pnlMode: PnlMode;
  balance?: number;
  color?: string;
  groupColor?: string;
  onColorChange: (broker: string, ticket: number, color: string) => void;
  onEdit: (p: Position) => void;
  onClose: (p: Position) => void;
  onOpenChart?: (p: Position) => void;
}

export function PositionCard({ position: p, pnlMode, balance, color, groupColor, onColorChange, onEdit, onClose, onOpenChart }: PositionCardProps) {
  const { open, expanded, touchHandlers, onSummaryClick } = useSwipeActions(() => onOpenChart?.(p));

  const pnlValue = calcPnl(p, pnlMode, balance);

  return (
    <div className={`${styles.card} ${expanded ? styles.cardExpanded : ''}`}>
      <div className={styles.swipeRow} {...touchHandlers}>
        <div className={styles.actions}>
          <div className={`${styles.actionsInner} ${open ? styles.actionsInnerOpen : ''} ${expanded ? styles.actionsInnerExpanded : ''}`}>
            <button type="button" className={styles.editBtn} onClick={() => onEdit(p)}>Edit</button>
            <button type="button" className={styles.closeBtn} onClick={() => onClose(p)}>Close</button>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          className={`${styles.summary} ${expanded ? styles.summaryActive : ''}`}
          onClick={onSummaryClick}
          onDoubleClick={() => onOpenChart?.(p)}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') onSummaryClick(); }}
          aria-expanded={expanded}
        >
          <span className={styles.label}>Symbol</span>
          <span className={styles.label}>Open</span>
          <span className={`${styles.label} ${styles.right}`}>P&amp;L</span>

          <span className={styles.symbolCell}>
            {groupColor && <GroupStar color={groupColor} />}
            <ColorBadge broker={p.broker!} ticket={p.ticket} color={color} onColorChange={onColorChange} />
            {isEngineMagic(p.magic) && <EngineMark state={p.engineManaged === false ? 'released' : 'managed'} />}
            <span className={p.type === 0 ? styles.buy : styles.sell}>{p.symbol}</span>
            <PinToggle broker={p.broker!} ticket={p.ticket} />
          </span>
          <span className={styles.value}>{fmt(p.openPrice, 5)}</span>
          <span className={`${pnlValue >= 0 ? styles.profit : styles.loss} ${styles.right} ${styles.pnl}`}>
            {fmtPnlMode(p, pnlMode, balance)}
          </span>
        </div>
      </div>

      {expanded && (
        <div className={styles.details}>
          <div className={styles.field}>
            <span className={styles.label}>Price</span>
            <span>{currentQuote(p) != null ? fmt(currentQuote(p)!, 5) : '—'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Lots</span>
            <span>{fmt(p.lots, 2)}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>SL</span>
            <span>{p.sl ? fmt(p.sl, 5) : '—'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>TP</span>
            <span>{p.tp ? fmt(p.tp, 5) : '—'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Swap</span>
            <span className={p.swap < 0 ? styles.loss : undefined}>{fmt(p.swap, 2)}{currencySymbol(p.currency) && ` ${currencySymbol(p.currency)}`}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Commission</span>
            <span className={p.commission < 0 ? styles.loss : styles.muted}>{fmt(p.commission, 2)}{currencySymbol(p.currency) && ` ${currencySymbol(p.currency)}`}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Broker</span>
            <span className={styles.brokerName}>{groupColor && <GroupStar color={groupColor} />} {p.broker}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Open Time</span>
            <span className={styles.date}>{fmtLocalTime(p.openTime, p.brokerOffset)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
