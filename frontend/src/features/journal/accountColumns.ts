// Spec 069: the Journal › Accounts columns; every one but Broker can be turned off in Settings.
export type AccountColumnKey =
  | 'broker' | 'name' | 'number' | 'trades' | 'balance' | 'equity' | 'profit'
  | 'dayPnl' | 'weekPnl' | 'monthPnl' | 'margin' | 'freeMargin' | 'leverage' | 'currency';

export const ACCOUNT_COLUMNS: readonly { key: AccountColumnKey; label: string }[] = [
  { key: 'broker', label: 'Broker' },
  { key: 'name', label: 'Account' },
  { key: 'number', label: 'Number' },
  { key: 'trades', label: 'Tr. / Or.' },
  { key: 'balance', label: 'Balance' },
  { key: 'equity', label: 'Equity' },
  { key: 'profit', label: 'Profit' },
  { key: 'dayPnl', label: 'Day P&L' },
  { key: 'weekPnl', label: 'Week P&L' },
  { key: 'monthPnl', label: 'Month P&L' },
  { key: 'margin', label: 'Margin' },
  { key: 'freeMargin', label: 'Free Margin' },
  { key: 'leverage', label: 'Leverage' },
  { key: 'currency', label: 'Currency' },
];

export const ALWAYS_SHOWN_COLUMN: AccountColumnKey = 'broker';

export const isColumnShown = (hidden: readonly string[], key: AccountColumnKey): boolean =>
  key === ALWAYS_SHOWN_COLUMN || !hidden.includes(key);

export interface PeriodPnl {
  day: number | null;
  week: number | null;
  month: number | null;
}

export const NO_PNL: PeriodPnl = { day: null, week: null, month: null };

export const PERIOD_OF: Partial<Record<AccountColumnKey, keyof PeriodPnl>> = { dayPnl: 'day', weekPnl: 'week', monthPnl: 'month' };
