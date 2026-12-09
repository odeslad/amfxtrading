import { LinkButton, StatusDot, Table, type TableColumn } from '../../shared/ui';
import { useVisibility } from '../../lib/visibility';
import type { Variant } from '../../lib/useStrategies';
import { variantText } from '../strategies/strategyRules';
import { inVariant } from '../strategies/crosses';
import type { AccountSettings } from './useEngineSettings';
import styles from './EngineSettings.module.css';

interface EngineAccountsTableProps {
  accounts: AccountSettings[];
  chosen: string | null;
  variantOf: (broker: string) => Variant | undefined;
  onChoose: (broker: string) => void;
}

const stateCell = (a: AccountSettings) => (
  <span className={styles.state}>
    <StatusDot state={a.on ? 'ok' : 'off'} label={a.on ? 'On' : 'Off'} />
    {a.on ? 'On' : 'Off'}
  </span>
);

// Spec 082 + 093: one row per account with its variant and own settings; picking one opens its settings.
export function EngineAccountsTable({ accounts, chosen, variantOf, onChoose }: EngineAccountsTableProps) {
  const variantName = (a: AccountSettings): string => {
    const variant = variantOf(a.broker);
    return variant ? variantText(variant) : '—';
  };
  const visibility = useVisibility();
  const pairsText = (a: AccountSettings): string => {
    const pairs = visibility.activeSymbols[a.broker] ?? [];
    const variant = variantOf(a.broker);
    return `${variant ? pairs.filter(p => inVariant(variant, p)).length : 0} / ${pairs.length}`;
  };
  const columns: TableColumn<AccountSettings>[] = [
    { key: 'broker', label: 'Account', mono: true, render: a => <LinkButton onClick={() => onChoose(a.broker)} aria-pressed={a.broker === chosen}>{a.broker.toUpperCase()}</LinkButton> },
    { key: 'state', label: 'State', render: stateCell },
    { key: 'variant', label: 'Variant', mono: true, render: variantName },
    { key: 'risk', label: 'Risk', mono: true, render: a => `${a.riskPct}%` },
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
          <span className={styles.summary}>{variantName(a)} · {a.riskPct}% · pairs {pairsText(a)}</span>
        </button>
      )}
    />
  );
}
