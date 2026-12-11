import { useEffect, useState, useCallback, useMemo, type ReactNode } from 'react';
import { apiFetch, errorMessage } from '../../lib/api';
import { useWs } from '../../lib/useWs';
import { useSort, type SortColumn } from '../../lib/useSort';
import { isVisible, useVisibility, visibleBrokers } from '../../lib/visibility';
import { useDisplaySettings } from '../../lib/useDisplaySettings';
import { useLivePositions } from './useLivePositions';
import { fmt, currencySymbol, isPending } from './utils/position';
import { AccountCard } from './AccountCard';
import { AccountPinToggle } from './AccountPinToggle';
import { matchesColorFilter } from './utils/colorFilter';
import { ColorSwatchButton } from './ColorBadge';
import { apiSend } from '../../lib/api';
import { ACCOUNT_COLUMNS, NO_PNL, PERIOD_OF, isColumnShown, type AccountColumnKey, type PeriodPnl } from './accountColumns';
import styles from './JournalPage.module.css';

interface Balance {
  id: number;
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
  timestamp: string;
  color: string;
}


const countsLabel = (c: AccountCounts): string => `${c.trades} / ${c.orders}`;

// Spec 055: open positions and pending orders per broker, from the live feed.
export interface AccountCounts {
  trades: number;
  orders: number;
}

const NO_COUNTS: AccountCounts = { trades: 0, orders: 0 };

const sortValue = (key: AccountColumnKey, b: Balance, pnl: PeriodPnl, counts: Map<string, AccountCounts>): string | number | null => {
  const period = PERIOD_OF[key];
  if (period) return pnl[period];
  switch (key) {
    case 'broker': return b.broker;
    case 'name': return b.name;
    case 'number': return b.number;
    case 'trades': return counts.get(b.broker)?.trades ?? 0;
    case 'balance': return b.balance;
    case 'equity': return b.equity;
    case 'profit': return b.profit;
    case 'margin': return b.margin;
    case 'freeMargin': return b.freeMargin;
    case 'leverage': return b.leverage;
    default: return b.currency;
  }
};

const buildColumns = (
  hidden: readonly string[], livePnl: Record<string, PeriodPnl>, counts: Map<string, AccountCounts>,
): SortColumn<Balance, AccountColumnKey>[] =>
  ACCOUNT_COLUMNS.filter(c => isColumnShown(hidden, c.key)).map(c => ({
    key: c.key,
    label: c.label,
    value: b => sortValue(c.key, b, livePnl[b.broker] ?? NO_PNL, counts),
  }));

const signedMoney = (value: number | null, currency: string): string =>
  value == null ? '—' : `${value >= 0 ? '+' : ''}${fmt(value, 2)} ${currencySymbol(currency)}`;

const pnlClass = (value: number | null): string =>
  value == null || value === 0 ? styles.muted : value > 0 ? styles.profit : styles.loss;

export interface AccountFilters {
  broker: string;
  name: string;
  color: string;
}

interface AccountsProps {
  onSelectBroker?: (broker: string) => void;
  filters: AccountFilters;
  onOptionsChange: (options: { brokers: string[]; colors: string[] }) => void;
}

export function Accounts({ onSelectBroker, filters, onOptionsChange }: AccountsProps) {
  const [balances, setBalances] = useState<Balance[]>([]);
  // Specs 068/069: the results since the day, week and month started come with each account message;
  // null while the pipe is not live.
  const [livePnl, setLivePnl] = useState<Record<string, PeriodPnl>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<Balance[]>('/balances')
      .then(setBalances)
      .catch(err => setError(errorMessage(err, 'Failed to load balances')))
      .finally(() => setLoading(false));
  }, []);

  const handleWsMessage = useCallback((data: unknown) => {
    if (typeof data !== 'object' || data === null) return;
    const msg = data as {
      type: string; broker: string; account: Balance;
      dayPnl?: number | null; weekPnl?: number | null; monthPnl?: number | null;
    };
    if (msg.type !== 'account') return;
    const value: PeriodPnl = { day: msg.dayPnl ?? null, week: msg.weekPnl ?? null, month: msg.monthPnl ?? null };
    setLivePnl(prev => {
      const old = prev[msg.broker];
      const same = old !== undefined && old.day === value.day && old.week === value.week && old.month === value.month;
      return same ? prev : { ...prev, [msg.broker]: value };
    });
    setBalances(prev => {
      const withoutBroker = prev.filter(b => b.broker !== msg.broker);
      // The colour is not in the EA's account message: keep the one loaded from /balances.
      const color = prev.find(b => b.broker === msg.broker)?.color ?? '';
      return [...withoutBroker, { ...msg.account, broker: msg.broker, color }]
        .sort((a, b) => a.broker.localeCompare(b.broker));
    });
  }, []);

  useWs(handleWsMessage);

  const setColor = useCallback((broker: string, color: string) => {
    setBalances(prev => prev.map(b => (b.broker === broker ? { ...b, color } : b)));
  }, []);
  const saveColor = (broker: string) => (color: string) => apiSend('/balances/color', 'PATCH', { broker, color });

  const visibility = useVisibility();
  const visible = useMemo(() => visibleBrokers(visibility, balances), [visibility, balances]);
  const { positions } = useLivePositions();
  const counts = useMemo(() => {
    const map = new Map<string, AccountCounts>();
    for (const p of positions) {
      if (!p.broker || !isVisible(visibility, p.broker, p.symbol)) continue;
      const c = map.get(p.broker) ?? { trades: 0, orders: 0 };
      if (isPending(p.type)) c.orders += 1; else c.trades += 1;
      map.set(p.broker, c);
    }
    return map;
  }, [positions, visibility]);
  const { hiddenAccountColumns } = useDisplaySettings();
  const columns = useMemo(
    () => buildColumns(hiddenAccountColumns, livePnl, counts),
    [hiddenAccountColumns, livePnl, counts],
  );
  const nameQuery = filters.name.trim().toLowerCase();
  const filtered = useMemo(
    () => visible.filter(b => (!filters.broker || b.broker === filters.broker) && (!nameQuery || b.name.toLowerCase().includes(nameQuery)) && matchesColorFilter(filters.color, b.color)),
    [visible, filters.broker, nameQuery, filters.color],
  );
  const optionsKey = [visible.map(b => b.broker), visible.map(b => b.color)].map(l => l.join('\u001f')).join('|');
  useEffect(() => {
    const [brokerList, colorList] = optionsKey.split('|').map(l => l.split('\u001f').filter(Boolean));
    onOptionsChange({
      brokers: [...brokerList].sort(),
      colors: [...new Set(colorList)],
    });
  }, [optionsKey, onOptionsChange]);
  const { sorted, sort, toggle } = useSort(filtered, columns, { key: 'broker', dir: 'asc' });

  const colorButton = (b: Balance) => (
    <ColorSwatchButton color={b.color} label={`${b.broker} colour`} onChange={c => setColor(b.broker, c)} onCycle={saveColor(b.broker)} />
  );

  const cellOf = (key: AccountColumnKey, b: Balance): [string | undefined, ReactNode] => {
    const pnl = livePnl[b.broker] ?? NO_PNL;
    const period = PERIOD_OF[key];
    if (period) return [pnlClass(pnl[period]), signedMoney(pnl[period], b.currency)];
    const money = (value: number) => `${fmt(value, 2)} ${currencySymbol(b.currency)}`;
    switch (key) {
      case 'broker': return [styles.broker, b.broker];
      case 'name': return [undefined, <span className={styles.symbolCell}>{colorButton(b)}{b.name}</span>];
      case 'number': return [undefined, b.number];
      case 'trades': return [undefined, countsLabel(counts.get(b.broker) ?? NO_COUNTS)];
      case 'balance': return [undefined, money(b.balance)];
      case 'equity': return [undefined, money(b.equity)];
      case 'profit': return [b.profit >= 0 ? styles.profit : styles.loss, signedMoney(b.profit, b.currency)];
      case 'margin': return [undefined, money(b.margin)];
      case 'freeMargin': return [undefined, money(b.freeMargin)];
      case 'leverage': return [undefined, `1:${b.leverage}`];
      default: return [undefined, b.currency];
    }
  };

  if (loading) return <div className={styles.empty}>Loading...</div>;
  if (error) return <div className={styles.empty}>{error}</div>;
  if (visible.length === 0) return <div className={styles.empty}>{balances.length === 0 ? 'No accounts' : 'Every account is hidden in Settings'}</div>;
  if (filtered.length === 0) return <div className={styles.empty}>No accounts match the filters</div>;

  return (
    <>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.pinCell} aria-label="Pin" />
              {columns.map(c => (
                <th
                  key={c.key}
                  className={`${styles.sortable} ${sort.key === c.key ? styles.sortActive : ''}`}
                  onClick={() => toggle(c.key)}
                  aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  {c.label}
                  {sort.key === c.key && <span className={styles.sortArrow}>{sort.dir === 'asc' ? '▲' : '▼'}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map(b => (
              <tr
                key={b.broker}
                className={[
                  onSelectBroker ? styles.accountRow : '',
                  (livePnl[b.broker] ?? NO_PNL).day == null ? styles.inactiveRow : '',
                ].join(' ')}
                onDoubleClick={() => onSelectBroker?.(b.broker)}
                title={onSelectBroker ? 'Double-click to see positions' : undefined}
              >
                <td className={styles.pinCell}><AccountPinToggle broker={b.broker} /></td>
                {columns.map(c => {
                  const [className, content] = cellOf(c.key, b);
                  return <td key={c.key} className={className}>{content}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.cards}>
        {sorted.map(b => (
          <AccountCard
            key={b.broker}
            balance={b}
            pnl={livePnl[b.broker] ?? NO_PNL}
            hiddenColumns={hiddenAccountColumns}
            counts={countsLabel(counts.get(b.broker) ?? NO_COUNTS)}
            colorBadge={colorButton(b)}
            onSelect={onSelectBroker ? () => onSelectBroker(b.broker) : undefined}
          />
        ))}
      </div>
    </>
  );
}
