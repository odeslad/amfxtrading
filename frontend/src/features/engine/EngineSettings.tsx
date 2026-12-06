import { Chip, Hint, Loading, Row, Section, Select, StatusDot, Toggle } from '../../shared/ui';
import { useVisibility } from '../../lib/visibility';
import { FROM_HOURS, hourLabel, TARGETS } from '../watchlist/watchlistFormat';
import { useEngineSettings } from './useEngineSettings';
import {
  PAUSE_FROM_OPTIONS, PAUSE_TO_OPTIONS, RISK_OPTIONS, SPREAD_RATIO_OPTIONS, SPREAD_WINDOW_OPTIONS, clockLabel, ratioLabel,
} from './engineOptions';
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
        <Row label="Risk per 1R" hint="Of balance; applies to new trades, open ones keep their lots" htmlFor="engine-risk">
          <Select id="engine-risk" size="sm" value={settings.riskPct} onChange={e => change({ riskPct: Number(e.target.value) })}>
            {RISK_OPTIONS.map(risk => <option key={risk} value={risk}>{risk}%</option>)}
          </Select>
        </Row>
        <Row label="No new trades" hint="Madrid time; signals in this window are skipped">
          <div className={styles.pair}>
            <label className={styles.pairLabel} htmlFor="engine-pause-from">from</label>
            <Select id="engine-pause-from" size="sm" value={settings.pauseFrom} onChange={e => change({ pauseFrom: Number(e.target.value) })}>
              {PAUSE_FROM_OPTIONS.map(minutes => <option key={minutes} value={minutes}>{clockLabel(minutes)}</option>)}
            </Select>
            <label className={styles.pairLabel} htmlFor="engine-pause-to">until</label>
            <Select id="engine-pause-to" size="sm" value={settings.pauseTo} onChange={e => change({ pauseTo: Number(e.target.value) })}>
              {PAUSE_TO_OPTIONS.map(minutes => <option key={minutes} value={minutes}>{clockLabel(minutes)}</option>)}
            </Select>
          </div>
        </Row>
        <Row label="Spread filter" hint="Skip a signal when the spread is over the limit × its average; Off = never skip">
          <div className={styles.pair}>
            <label className={styles.pairLabel} htmlFor="engine-spread-ratio">limit</label>
            <Select id="engine-spread-ratio" size="sm" value={settings.spreadRatio} onChange={e => change({ spreadRatio: Number(e.target.value) })}>
              {SPREAD_RATIO_OPTIONS.map(ratio => <option key={ratio} value={ratio}>{ratioLabel(ratio)}</option>)}
            </Select>
            <label className={styles.pairLabel} htmlFor="engine-spread-window">window</label>
            <Select id="engine-spread-window" size="sm" value={settings.spreadWindow} disabled={settings.spreadRatio === 0} onChange={e => change({ spreadWindow: Number(e.target.value) })}>
              {SPREAD_WINDOW_OPTIONS.map(minutes => <option key={minutes} value={minutes}>{minutes} min</option>)}
            </Select>
          </div>
        </Row>
        <Row label="Spread saving" hint="Limit at the signal price when the price is not there yet; off = always at market" inline>
          <Toggle checked={settings.spreadSaving} onChange={spreadSaving => change({ spreadSaving })} label="Spread saving on/off" />
        </Row>
      </Section>
      <Hint tone="warning" boxed title="Session rules (fixed)">
        Every trade closed and every limit cancelled at 22:45 (Madrid)
      </Hint>
      <Hint>Changes are saved at once and apply from the next signal. Off: no new entries; open trades keep their stop and are still closed by the exit rules.</Hint>
      <EngineLog />
    </div>
  );
}
