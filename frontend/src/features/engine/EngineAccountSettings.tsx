import { Row, Section, Select, StatusDot, Toggle, PairPicker } from '../../shared/ui';
import { FROM_HOURS, hourLabel, TARGETS } from '../watchlist/watchlistFormat';
import {
  PAUSE_FROM_OPTIONS, PAUSE_TO_OPTIONS, RISK_OPTIONS, SPREAD_RATIO_OPTIONS, SPREAD_WINDOW_OPTIONS, clockLabel, ratioLabel, targetLabel,
} from './engineOptions';
import { useVisibility } from '../../lib/visibility';
import type { AccountChange, AccountSettings } from './useEngineSettings';
import styles from './EngineSettings.module.css';

interface EngineAccountSettingsProps {
  account: AccountSettings;
  onChange: (change: AccountChange) => void;
}

// Spec 082: the chosen account's settings; each change is saved at once and applies from its next signal.
export function EngineAccountSettings({ account, onChange }: EngineAccountSettingsProps) {
  const visibility = useVisibility();
  const pairs = visibility.activeSymbols[account.broker] ?? [];
  const id = (name: string) => `engine-${account.broker}-${name}`;
  const title = (
    <span className={styles.state}>
      <StatusDot state={account.on ? 'ok' : 'off'} label={account.on ? 'On' : 'Off'} />
      {account.broker.toUpperCase()} · settings
    </span>
  );

  return (
    <Section title={title} accent="orange" actions={<Toggle checked={account.on} onChange={on => onChange({ on })} label={`${account.broker} on/off`} />}>
      <Row label="From" hint="Signals before this hour are not traded" htmlFor={id('from')}>
        <Select id={id('from')} size="sm" value={account.fromHour} onChange={e => onChange({ fromHour: Number(e.target.value) })}>
          {FROM_HOURS.map(hour => <option key={hour} value={hour}>{hourLabel(hour)}</option>)}
        </Select>
      </Row>
      <Row label="Target" hint="Off: exit by stop, next signal or 22:45" htmlFor={id('target')}>
        <Select id={id('target')} size="sm" value={account.target} onChange={e => onChange({ target: Number(e.target.value) })}>
          {TARGETS.map(target => <option key={target} value={target}>{targetLabel(target)}</option>)}
        </Select>
      </Row>
      <Row label="Risk per 1R" hint="Of balance; open trades keep their lots" htmlFor={id('risk')}>
        <Select id={id('risk')} size="sm" value={account.riskPct} onChange={e => onChange({ riskPct: Number(e.target.value) })}>
          {RISK_OPTIONS.map(risk => <option key={risk} value={risk}>{risk}%</option>)}
        </Select>
      </Row>
      <Row label="No new trades" hint="Madrid time; signals in this window are skipped">
        <div className={styles.pair}>
          <label className={styles.pairLabel} htmlFor={id('pause-from')}>from</label>
          <Select id={id('pause-from')} size="sm" value={account.pauseFrom} onChange={e => onChange({ pauseFrom: Number(e.target.value) })}>
            {PAUSE_FROM_OPTIONS.map(minutes => <option key={minutes} value={minutes}>{clockLabel(minutes)}</option>)}
          </Select>
          <label className={styles.pairLabel} htmlFor={id('pause-to')}>until</label>
          <Select id={id('pause-to')} size="sm" value={account.pauseTo} onChange={e => onChange({ pauseTo: Number(e.target.value) })}>
            {PAUSE_TO_OPTIONS.map(minutes => <option key={minutes} value={minutes}>{clockLabel(minutes)}</option>)}
          </Select>
        </div>
      </Row>
      <Row label="Pairs" hint="Signals of a pair turned off are skipped" stacked>
        <PairPicker pairs={pairs} pairsOff={account.pairsOff} onChange={pairsOff => onChange({ pairsOff })} emptyText="No active pairs on this broker" />
      </Row>
      <Row label="Spread filter" hint="Skip a signal when the spread is over the limit × its average; Off = never skip">
        <div className={styles.pair}>
          <label className={styles.pairLabel} htmlFor={id('spread-ratio')}>limit</label>
          <Select id={id('spread-ratio')} size="sm" value={account.spreadRatio} onChange={e => onChange({ spreadRatio: Number(e.target.value) })}>
            {SPREAD_RATIO_OPTIONS.map(ratio => <option key={ratio} value={ratio}>{ratioLabel(ratio)}</option>)}
          </Select>
          <label className={styles.pairLabel} htmlFor={id('spread-window')}>window</label>
          <Select id={id('spread-window')} size="sm" value={account.spreadWindow} disabled={account.spreadRatio === 0} onChange={e => onChange({ spreadWindow: Number(e.target.value) })}>
            {SPREAD_WINDOW_OPTIONS.map(minutes => <option key={minutes} value={minutes}>{minutes} min</option>)}
          </Select>
        </div>
      </Row>
      <Row label="Spread saving" hint="Limit at the signal price when the price is not there yet; off = always at market" inline>
        <Toggle checked={account.spreadSaving} onChange={spreadSaving => onChange({ spreadSaving })} label="Spread saving on/off" />
      </Row>
    </Section>
  );
}
