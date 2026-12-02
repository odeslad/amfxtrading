import { ACCOUNT_COLUMNS, ALWAYS_SHOWN_COLUMN, isColumnShown, type AccountColumnKey } from '../journal/accountColumns';
import { Row, Section, Toggle } from '../../shared/ui';
import type { DisplaySettingsProps } from './displaySettings';
import styles from './displaySettings.module.css';

// Settings › Journal: the Journal › Accounts columns, also the fields of each card on mobile (spec 069).
export function JournalSettings({ display, onChange }: DisplaySettingsProps) {
  const toggleColumn = (key: AccountColumnKey, on: boolean) => {
    const hidden = ACCOUNT_COLUMNS
      .filter(c => c.key !== ALWAYS_SHOWN_COLUMN && (c.key === key ? !on : !isColumnShown(display.hiddenAccountColumns, c.key)))
      .map(c => c.key);
    onChange({ hiddenAccountColumns: hidden });
  };

  return (
    <Section
      title="Accounts columns"
      description="Columns of Journal › Accounts; on mobile, the fields of each card. Same on every device."
    >
      <div className={`${styles.fieldGrid} ${styles.columnFlow}`}>
        {ACCOUNT_COLUMNS.map(c => {
          const locked = c.key === ALWAYS_SHOWN_COLUMN;
          return (
            <Row key={c.key} label={locked ? `${c.label} · always shown` : c.label} inline>
              <Toggle
                checked={isColumnShown(display.hiddenAccountColumns, c.key)}
                onChange={on => toggleColumn(c.key, on)}
                label={c.label}
                disabled={locked}
              />
            </Row>
          );
        })}
      </div>
    </Section>
  );
}
