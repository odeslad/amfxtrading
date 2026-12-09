import { Row, Section, Select, StatusDot, Toggle } from '../../shared/ui';
import type { Variant } from '../../lib/useStrategies';
import { variantText } from '../strategies/strategyRules';
import { RISK_OPTIONS } from './engineOptions';
import type { AccountChange, AccountSettings } from './useEngineSettings';
import styles from './EngineSettings.module.css';

interface EngineAccountSettingsProps {
  account: AccountSettings;
  variantId: number;
  variants: Variant[];
  onChange: (change: AccountChange) => void;
}

// Spec 082 + 093: the chosen account's own settings; From and pairs come from its variant, the TP from its strategy.
export function EngineAccountSettings({ account, variantId, variants, onChange }: EngineAccountSettingsProps) {
  const id = (name: string) => `engine-${account.broker}-${name}`;
  const title = (
    <span className={styles.state}>
      <StatusDot state={account.on ? 'ok' : 'off'} label={account.on ? 'On' : 'Off'} />
      {account.broker.toUpperCase()} · settings
    </span>
  );

  return (
    <Section title={title} accent="orange" actions={<Toggle checked={account.on} onChange={on => onChange({ on })} label={`${account.broker} on/off`} />}>
      <Row label="Variant" hint="Its From and pairs; edit them with the pencil above" htmlFor={id('variant')}>
        <Select id={id('variant')} size="sm" value={variantId} onChange={e => onChange({ variantId: Number(e.target.value) })}>
          {variants.map(v => <option key={v.id} value={v.id}>{variantText(v)}</option>)}
        </Select>
      </Row>
      <Row label="Risk per 1R" hint="Of balance; open trades keep their lots" htmlFor={id('risk')}>
        <Select id={id('risk')} size="sm" value={account.riskPct} onChange={e => onChange({ riskPct: Number(e.target.value) })}>
          {RISK_OPTIONS.map(risk => <option key={risk} value={risk}>{risk}%</option>)}
        </Select>
      </Row>
      <Row label="Spread saving" hint="Limit at the signal price when the price is not there yet; off = always at market" inline>
        <Toggle checked={account.spreadSaving} onChange={spreadSaving => onChange({ spreadSaving })} label="Spread saving on/off" />
      </Row>
    </Section>
  );
}
