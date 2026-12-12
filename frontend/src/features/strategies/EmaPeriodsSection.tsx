import { useState } from 'react';
import { Hint, NumberInput, ProgressBar, Row, Section } from '../../shared/ui';
import type { EmaPeriods, RecomputeStatus } from '../../lib/useStrategies';
import styles from './EmaPeriodsSection.module.css';

interface EmaPeriodsSectionProps {
  periods: EmaPeriods;
  recompute: RecomputeStatus | null;
  /** Spec 100: Swing has no M5 EMAs and recomputes its trades pair by pair. */
  swing?: boolean;
  onChange: (label: string, text: string, patch: Partial<EmaPeriods>) => void;
}

interface Timeframe {
  label: string;
  hint: string;
  fast: keyof EmaPeriods;
  slow: keyof EmaPeriods;
}

const TIMEFRAMES: Timeframe[] = [
  { label: 'D1', hint: 'Daily trend', fast: 'd1Fast', slow: 'd1Slow' },
  { label: 'H1', hint: 'Trend and zone', fast: 'h1Fast', slow: 'h1Slow' },
  { label: 'M5', hint: 'Signal', fast: 'm5Fast', slow: 'm5Slow' },
];

const SWING_TIMEFRAMES: Timeframe[] = [
  TIMEFRAMES[0],
  { label: 'H1', hint: 'Signal and exit', fast: 'h1Fast', slow: 'h1Slow' },
];

const MIN_PERIOD = 2;
const MAX_PERIOD = 500;

const validPeriod = (value: number): boolean => Number.isInteger(value) && value >= MIN_PERIOD && value <= MAX_PERIOD;

// Spec 097: the fast and slow EMA of each timeframe; a change is confirmed by the panel and
// recomputes the watchlist, whose progress shows here.
export function EmaPeriodsSection({ periods, recompute, swing = false, onChange }: EmaPeriodsSectionProps) {
  const [error, setError] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);

  const handleBlur = (tf: Timeframe, key: keyof EmaPeriods, raw: string) => {
    const value = Number(raw);
    if (value === periods[key]) return;
    const next = { ...periods, [key]: value };
    const refused = !validPeriod(value) ? `${tf.label}: each EMA must be a whole number ${MIN_PERIOD}–${MAX_PERIOD}`
      : next[tf.fast] >= next[tf.slow] ? `${tf.label}: the fast EMA must be below the slow one` : null;
    setError(refused);
    setResetKey(k => k + 1);
    if (!refused) onChange(`${tf.label} EMAs`, `${next[tf.fast]} / ${next[tf.slow]}`, { [key]: value });
  };

  const timeframes = swing ? SWING_TIMEFRAMES : TIMEFRAMES;
  const progressText = recompute && (swing
    ? `Recomputing the swing trades · ${recompute.done} / ${recompute.total} pairs`
    : `Recomputing the watchlist · ${recompute.done} / ${recompute.total} days`);
  const percent = recompute && recompute.total > 0 ? (recompute.done / recompute.total) * 100 : 0;

  return (
    <Section title="EMAs" accent="orange">
      <div className={styles.head}><span>Fast</span><span>Slow</span></div>
      {timeframes.map(tf => (
        <Row key={tf.label} label={tf.label} hint={tf.hint} htmlFor={`ema-${tf.fast}`}>
          <span className={styles.pair}>
            {[tf.fast, tf.slow].map(key => (
              <NumberInput
                key={`${key}-${periods[key]}-${resetKey}`}
                id={`ema-${key}`}
                size="sm"
                inputMode="numeric"
                aria-label={`${tf.label} ${key === tf.fast ? 'fast' : 'slow'} EMA`}
                defaultValue={periods[key]}
                invalid={error?.startsWith(tf.label) ?? false}
                onBlur={e => handleBlur(tf, key, e.target.value)}
              />
            ))}
          </span>
        </Row>
      ))}
      {error && <Hint tone="error">{error}</Hint>}
      {recompute ? (
        <div className={styles.progress}>
          <span className={styles.progressText}>{progressText}</span>
          <ProgressBar value={percent} />
        </div>
      ) : <Hint>{swing ? 'Changing them recomputes every swing trade and its Stats (about a minute).' : 'Changing them recomputes the watchlist and its Stats, as far back as the M5 candles go.'}</Hint>}
    </Section>
  );
}
