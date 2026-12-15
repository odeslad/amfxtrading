import { Button, Field, Hint, IconButton, IsoDateInput, NumberInput, Segmented, Select, TextInput, type SegmentOption } from '../../shared/ui';
import { IconRandom, IconStepBack, IconStepForward } from '../../shared/ui/icons';
import { TF_SECONDS } from '../chart/candles';
import { STEP_TIMEFRAMES, type StepTimeframe } from './replayCandles';
import styles from './BacktestBar.module.css';

export type TpRatio = '1' | '2' | '3';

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
  // The smallest chart shown: no step below it.
  minStep: string;
  onBack: () => void;
  onForward: () => void;
  canBack: boolean;
  canForward: boolean;
  busy: boolean;
  instantLabel: string | null;
  error: string | null;
  spread: string;
  onSpreadChange: (spread: string) => void;
  slPips: string;
  onSlPipsChange: (pips: string) => void;
  tpRatio: TpRatio;
  onTpRatioChange: (ratio: TpRatio) => void;
  // Why positions cannot be opened at this instant.
  tradeNotice: string | null;
  positionError: string | null;
  notebookLabel: string;
  notebookOpen: boolean;
  onToggleNotebook: () => void;
}

const TP_OPTIONS: SegmentOption<TpRatio>[] = [{ value: '1', label: '1R' }, { value: '2', label: '2R' }, { value: '3', label: '3R' }];

export function BacktestBar({
  brokers, symbols, broker, symbol, onBrokerChange, onSymbolChange, date, onDateChange, onRandom,
  startTime, onStartTimeChange, step, onStepChange, minStep, onBack, onForward, canBack, canForward, busy, instantLabel, error,
  spread, onSpreadChange, slPips, onSlPipsChange, tpRatio, onTpRatioChange, tradeNotice, positionError,
  notebookLabel, notebookOpen, onToggleNotebook,
}: BacktestBarProps) {
  const stepOptions: SegmentOption<StepTimeframe>[] = STEP_TIMEFRAMES.map(tf => ({ value: tf, label: tf, disabled: TF_SECONDS[tf] < TF_SECONDS[minStep] }));

  return (
    <div className={styles.bar}>
      <div className={styles.controls}>
        <div className={styles.broker}>
          <Field label="Broker" htmlFor="backtest-broker">
            <Select id="backtest-broker" value={broker} onChange={e => onBrokerChange(e.target.value)}>
              {brokers.map(b => <option key={b} value={b}>{b}</option>)}
            </Select>
          </Field>
        </div>
        <div className={styles.pair}>
          <Field label="Pair" htmlFor="backtest-symbol">
            <Select id="backtest-symbol" value={symbol} onChange={e => onSymbolChange(e.target.value)}>
              {symbols.map(s => <option key={s} value={s}>{s}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Date" htmlFor="backtest-date">
          <div className={styles.group}>
            <div className={styles.date}>
              <IsoDateInput id="backtest-date" value={date} onChange={onDateChange} invalid={error !== null} />
            </div>
            <IconButton icon={<IconRandom size={16} />} label="Random date" size="md" onClick={onRandom} disabled={busy || !symbol} />
          </div>
        </Field>
        <Field label="Start" htmlFor="backtest-start">
          <TextInput
            id="backtest-start"
            type="time"
            className={styles.time}
            value={startTime}
            onChange={e => { if (e.target.value) onStartTimeChange(e.target.value); }}
          />
        </Field>
        <Field label="Step">
          <Segmented options={stepOptions} value={step} onChange={onStepChange} label="Step timeframe" />
        </Field>
        <Field label="Move · ← →">
          <div className={styles.group}>
            <Button variant="outlined" className={styles.move} onClick={onBack} disabled={!canBack} aria-label="Back one candle">
              <IconStepBack />
            </Button>
            <Button variant="primary" className={styles.move} onClick={onForward} disabled={!canForward} aria-label="Forward one candle">
              <IconStepForward />
            </Button>
          </div>
        </Field>
        <Field label="Spread · pips" htmlFor="backtest-spread">
          <NumberInput
            id="backtest-spread"
            className={styles.spread}
            min={0}
            step={0.1}
            value={spread}
            onChange={e => onSpreadChange(e.target.value)}
          />
        </Field>
        <Field label="SL · pips" htmlFor="backtest-sl">
          <NumberInput
            id="backtest-sl"
            className={styles.spread}
            min={0}
            step={1}
            value={slPips}
            onChange={e => onSlPipsChange(e.target.value)}
          />
        </Field>
        <Field label="TP">
          <Segmented options={TP_OPTIONS} value={tpRatio} onChange={onTpRatioChange} label="Take profit in R" />
        </Field>
        <Field label="Notebook">
          <Button variant="outlined" className={notebookOpen ? styles.notebookOn : styles.notebook} aria-pressed={notebookOpen} onClick={onToggleNotebook}>
            {notebookLabel}
          </Button>
        </Field>
        <div className={styles.instant}>
          <span className={styles.instantLabel}>Now showing</span>
          <span className={instantLabel ? styles.instantValue : styles.instantNone}>{instantLabel ?? '—'}</span>
        </div>
      </div>
      {error && <Hint tone="error">{error}</Hint>}
      {positionError && <Hint tone="error">{positionError}</Hint>}
      {tradeNotice && <Hint tone="warning">{tradeNotice}</Hint>}
    </div>
  );
}
