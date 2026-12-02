import { useRef, useState, type ReactNode } from 'react';
import { fmt, currencySymbol } from './utils/position';
import styles from './JournalPage.module.css';
import accountStyles from './Accounts.module.css';
import { isColumnShown, type AccountColumnKey, type PeriodPnl } from './accountColumns';

const DOUBLE_TAP_MS = 300;

const pnlClass = (value: number | null): string =>
  value == null || value === 0 ? styles.muted : value > 0 ? styles.profit : styles.loss;

const signedMoney = (value: number | null, currency: string): string =>
  value == null ? '—' : `${value >= 0 ? '+' : ''}${fmt(value, 2)} ${currencySymbol(currency)}`;

interface Balance {
  broker: string;
  balance: number;
  equity: number;
  profit: number;
  margin: number;
  freeMargin: number;
  leverage: number;
  currency: string;
  name: string;
  number: number;
}

interface CardField {
  key: AccountColumnKey;
  label: string;
  value: string;
  className?: string;
  wide?: boolean;
}

interface AccountCardProps {
  balance: Balance;
  pnl: PeriodPnl;
  hiddenColumns: readonly string[];
  counts: string;
  onSelect?: () => void;
  colorBadge?: ReactNode;
}

export function AccountCard({ balance: b, pnl, hiddenColumns, counts, onSelect, colorBadge }: AccountCardProps) {
  const [expanded, setExpanded] = useState(false);
  const lastTapTime = useRef(0);

  // iOS Safari doesn't fire dblclick on double-tap, so detect it from clicks.
  const onSummaryClick = () => {
    const now = Date.now();
    if (onSelect && now - lastTapTime.current < DOUBLE_TAP_MS) {
      onSelect();
      lastTapTime.current = 0;
      return;
    }
    lastTapTime.current = now;
    setExpanded(prev => !prev);
  };

  const money = (value: number) => `${fmt(value, 2)} ${currencySymbol(b.currency)}`;
  const fields: CardField[] = [
    { key: 'number', label: 'Number', value: `#${b.number}` },
    { key: 'balance', label: 'Balance', value: money(b.balance) },
    { key: 'equity', label: 'Equity', value: money(b.equity) },
    { key: 'dayPnl', label: 'Day P&L', value: signedMoney(pnl.day, b.currency), className: pnlClass(pnl.day) },
    { key: 'weekPnl', label: 'Week P&L', value: signedMoney(pnl.week, b.currency), className: pnlClass(pnl.week) },
    { key: 'monthPnl', label: 'Month P&L', value: signedMoney(pnl.month, b.currency), className: pnlClass(pnl.month) },
    { key: 'margin', label: 'Margin', value: money(b.margin) },
    { key: 'freeMargin', label: 'Free Margin', value: money(b.freeMargin) },
    { key: 'leverage', label: 'Leverage', value: `1:${b.leverage}`, wide: true },
    { key: 'currency', label: 'Currency', value: b.currency, wide: true },
  ];

  return (
    <div className={`${accountStyles.card} ${expanded ? accountStyles.cardExpanded : ''} ${pnl.day == null ? accountStyles.cardInactive : ''}`}>
      {colorBadge && <span className={accountStyles.badge}>{colorBadge}</span>}
      <button
        type="button"
        className={`${accountStyles.summary} ${expanded ? accountStyles.summaryActive : ''}`}
        onClick={onSummaryClick}
        onDoubleClick={onSelect}
        aria-expanded={expanded}
      >
        <span className={accountStyles.label}>Broker</span>
        <span className={accountStyles.label}>Tr. / Or.</span>
        <span className={`${accountStyles.label} ${accountStyles.right}`}>P&amp;L</span>

        <span className={accountStyles.accountName}>{b.broker}</span>
        <span className={accountStyles.accountName}>{counts}</span>
        <span className={`${b.profit >= 0 ? styles.profit : styles.loss} ${accountStyles.pnl} ${accountStyles.right}`}>
          {b.profit >= 0 ? '+' : ''}{fmt(b.profit, 2)} {currencySymbol(b.currency)}
        </span>
      </button>

      {expanded && (
        <div className={accountStyles.details}>
          {fields.filter(f => isColumnShown(hiddenColumns, f.key)).map(f => (
            <div key={f.key} className={f.wide ? accountStyles.fieldWide : accountStyles.field}>
              <span className={accountStyles.label}>{f.label}</span>
              <span className={`${accountStyles.fieldValue} ${f.className ?? ''}`}>{f.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
