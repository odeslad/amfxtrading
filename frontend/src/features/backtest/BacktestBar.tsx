import { Button, Field, Hint, IsoDateInput, Segmented, Select, TextInput, type SegmentOption } from '../../shared/ui';
import { IconStepBack, IconStepForward } from '../../shared/ui/icons';
import { STEP_TIMEFRAMES, type StepTimeframe } from './replayCandles';
import styles from './BacktestBar.module.css';

interface BacktestBarProps {
  brokers: string[];
  symbols: string[];
  broker: string;
  symbol: string;
  onBrokerChange: (broker: string) => void;
  onSymbolChange: (symbol: string) => void;
  date: string;
  onDateChange: (date: string) => void;
  onRandom: () => void;
  startTime: string;
  onStartTimeChange: (time: string) => void;
  step: StepTimeframe;
  onStepChange: (step: StepTimeframe) => void;
  onBack: () => void;
  onForward: () => void;
  canBack: boolean;
  canForward: boolean;
  busy: boolean;
  instantLabel: string | null;
  error: string | null;
}

const STEP_OPTIONS: SegmentOption<StepTimeframe>[] = STEP_TIMEFRAMES.map(tf => ({ value: tf, label: tf }));

export function BacktestBar({
  brokers, symbols, broker, symbol, onBrokerChange, onSymbolChange, date, onDateChange, onRandom,
  startTime, onStartTimeChange, step, onStepChange, onBack, onForward, canBack, canForward, busy, instantLabel, error,
}: BacktestBarProps) {
  return (
    <div className={styles.bar}>
      <div className={styles.controls}>
        <Field label="Broker" htmlFor="backtest-broker">
          <Select id="backtest-broker" value={broker} onChange={e => onBrokerChange(e.target.value)}>
            {brokers.map(b => <option key={b} value={b}>{b}</option>)}
          </Select>
        </Field>
        <Field label="Pair" htmlFor="backtest-symbol">
          <Select id="backtest-symbol" value={symbol} onChange={e => onSymbolChange(e.target.value)}>
            {symbols.map(s => <option key={s} value={s}>{s}</option>)}
          </Select>
        </Field>
        <span className={styles.divider} aria-hidden="true" />
        <Field label="Date" htmlFor="backtest-date">
          <div className={styles.group}>
            <IsoDateInput id="backtest-date" value={date} onChange={onDateChange} invalid={error !== null} />
            <Button variant="outlined" onClick={onRandom} disabled={busy || !symbol}>Random</Button>
          </div>
        </Field>
        <Field label="Start time" htmlFor="backtest-start">
          <TextInput
            id="backtest-start"
            type="time"
            className={styles.time}
            value={startTime}
            onChange={e => { if (e.target.value) onStartTimeChange(e.target.value); }}
          />
        </Field>
        <Field label="Step">
          <Segmented options={STEP_OPTIONS} value={step} onChange={onStepChange} label="Step timeframe" />
        </Field>
        <Field label="Move · ← → keys">
          <div className={styles.group}>
            <Button variant="outlined" className={styles.move} onClick={onBack} disabled={!canBack} aria-label="Back one candle">
              <IconStepBack />
            </Button>
            <Button variant="primary" className={styles.move} onClick={onForward} disabled={!canForward} aria-label="Forward one candle">
              <IconStepForward />
            </Button>
          </div>
        </Field>
        <div className={styles.instant}>
          <span className={styles.instantLabel}>Now showing</span>
          <span className={instantLabel ? styles.instantValue : styles.instantNone}>{instantLabel ?? '—'}</span>
        </div>
      </div>
      {error && <Hint tone="error">{error}</Hint>}
    </div>
  );
}
