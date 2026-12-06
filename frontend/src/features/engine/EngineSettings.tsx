import { Chip, Hint, Loading, Row, Section, Select, StatusDot, Toggle } from '../../shared/ui';
import { useVisibility } from '../../lib/visibility';
import { FROM_HOURS, hourLabel, TARGETS } from '../watchlist/watchlistFormat';
import { useEngineSettings } from './useEngineSettings';
import { EngineLog } from './EngineLog';
import styles from './EngineSettings.module.css';

const targetLabel = (target: number): string => (target === 0 ? 'Off' : `${target}R`);

// Spec 077: Engine › Settings. Every change is saved at once and applies from the next signal.
export function EngineSettings() {
  const { settings, change } = useEngineSettings();
  const visibility = useVisibility();

  if (!settings) return <Loading />;

  const brokers = [...new Set([...Object.keys(visibility.activeSymbols), ...settings.brokers])].sort((a, b) => a.localeCompare(b));

  const toggleBroker = (broker: string) => {
    const chosen = settings.brokers.includes(broker);
    change({ brokers: chosen ? settings.brokers.filter(b => b !== broker) : [...settings.brokers, broker] });
  };

  const header = (
    <span className={styles.state}>
      <StatusDot state={settings.on ? 'ok' : 'off'} label={settings.on ? 'Engine on' : 'Engine off'} />
      Engine {settings.on ? 'on' : 'off'}
    </span>
  );

  return (
    <div className={styles.page}>
      <Section title={header} accent="orange" actions={<Toggle checked={settings.on} onChange={on => change({ on })} label="Engine on/off" />}>
        <Row label="Accounts" hint="Each account trades its own watchlist signals" stacked>
          <div className={styles.chips}>
            {brokers.map(broker => (
              <Chip key={broker} selected={settings.brokers.includes(broker)} aria-pressed={settings.brokers.includes(broker)} onClick={() => toggleBroker(broker)}>
                {broker.toUpperCase()}
              </Chip>
            ))}
          </div>
        </Row>
        <Row label="From" hint="Signals before this hour are not traded, as in the list" htmlFor="engine-from">
          <Select id="engine-from" size="sm" value={settings.fromHour} onChange={e => change({ fromHour: Number(e.target.value) })}>
            {FROM_HOURS.map(hour => <option key={hour} value={hour}>{hourLabel(hour)}</option>)}
          </Select>
        </Row>
        <Row label="Target" hint="Off: exit by stop, next signal or 22:45" htmlFor="engine-target">
          <Select id="engine-target" size="sm" value={settings.target} onChange={e => change({ target: Number(e.target.value) })}>
            {TARGETS.map(target => <option key={target} value={target}>{targetLabel(target)}</option>)}
          </Select>
        </Row>
        <Row label="Risk per 1R">
          <span className={styles.value}>{settings.riskPct}% of balance</span>
        </Row>
        <Row label="Spread saving" hint="Limit at the signal price when the price is not there yet; off = always at market" inline>
          <Toggle checked={settings.spreadSaving} onChange={spreadSaving => change({ spreadSaving })} label="Spread saving on/off" />
        </Row>
      </Section>
      <Hint tone="warning" boxed title="Session rules (fixed)">
        No new trades from 22:45 to 02:00 (Madrid) · Every trade closed and every limit cancelled at 22:45 · A signal is skipped when the spread is over 2× its 10-min average
      </Hint>
      <Hint>Changes are saved at once and apply from the next signal. Off: no new entries; open trades keep their stop and are still closed by the exit rules.</Hint>
      <EngineLog />
    </div>
  );
}
