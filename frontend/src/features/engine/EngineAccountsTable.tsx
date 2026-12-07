import { LinkButton, StatusDot, Table, type TableColumn, pairsOnCount } from '../../shared/ui';
import { hourLabel } from '../watchlist/watchlistFormat';
import { pauseLabel, spreadLabel, targetLabel } from './engineOptions';
import { useVisibility } from '../../lib/visibility';
import type { AccountSettings } from './useEngineSettings';
import styles from './EngineSettings.module.css';

interface EngineAccountsTableProps {
  accounts: AccountSettings[];
  chosen: string | null;
  onChoose: (broker: string) => void;
}

const summary = (a: AccountSettings): string =>
  `From ${hourLabel(a.fromHour)} · ${targetLabel(a.target)} · ${a.riskPct}% · pause ${pauseLabel(a.pauseFrom, a.pauseTo)} · spread ${spreadLabel(a.spreadRatio, a.spreadWindow)}`;

const stateCell = (a: AccountSettings) => (
  <span className={styles.state}>
    <StatusDot state={a.on ? 'ok' : 'off'} label={a.on ? 'On' : 'Off'} />
    {a.on ? 'On' : 'Off'}
  </span>
);

// Spec 082: one row per account with its settings in short; picking one opens its settings.
export function EngineAccountsTable({ accounts, chosen, onChoose }: EngineAccountsTableProps) {
  const visibility = useVisibility();
  const pairsText = (a: AccountSettings): string => {
    const pairs = visibility.activeSymbols[a.broker] ?? [];
    return `${pairsOnCount(pairs, a.pairsOff)} / ${pairs.length}`;
  };
  const columns: TableColumn<AccountSettings>[] = [
    { key: 'broker', label: 'Account', mono: true, render: a => <LinkButton onClick={() => onChoose(a.broker)} aria-pressed={a.broker === chosen}>{a.broker.toUpperCase()}</LinkButton> },
    { key: 'state', label: 'State', render: stateCell },
    { key: 'from', label: 'From', mono: true, render: a => hourLabel(a.fromHour) },
    { key: 'target', label: 'Target', mono: true, render: a => targetLabel(a.target) },
    { key: 'risk', label: 'Risk', mono: true, render: a => `${a.riskPct}%` },
    { key: 'pause', label: 'No new trades', mono: true, render: a => pauseLabel(a.pauseFrom, a.pauseTo) },
    { key: 'spread', label: 'Spread', mono: true, render: a => spreadLabel(a.spreadRatio, a.spreadWindow) },
    { key: 'pairs', label: 'Pairs', mono: true, render: pairsText },
    { key: 'saving', label: 'Saving', mono: true, render: a => (a.spreadSaving ? 'On' : 'Off') },
  ];

  return (
    <Table
      columns={columns}
      rows={accounts}
      rowKey={a => a.broker}
      rowTone={a => (a.broker === chosen ? 'selected' : a.on ? undefined : 'muted')}
      renderCard={a => (
        <button type="button" className={`${styles.accountCard} ${a.broker === chosen ? styles.chosen : ''}`} onClick={() => onChoose(a.broker)} aria-pressed={a.broker === chosen}>
          <span className={styles.accountTop}>{a.broker.toUpperCase()} {stateCell(a)}</span>
          <span className={styles.summary}>{summary(a)} · pairs {pairsText(a)}</span>
        </button>
      )}
    />
  );
}
