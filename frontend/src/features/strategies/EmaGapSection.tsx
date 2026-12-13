import { useState } from 'react';
import { Hint, NumberInput, Row, Section } from '../../shared/ui';
import type { StrategySettings } from '../../lib/useStrategies';
import styles from './EmaGapSection.module.css';

type GapKey = 'emaGapMin' | 'emaGapMax';

interface EmaGapSectionProps {
  min: number | null;
  max: number | null;
  fast: number;
  slow: number;
  onChange: (label: string, text: string, patch: Partial<StrategySettings>) => void;
}

interface Limit {
  key: GapKey;
  label: string;
  hint: string;
}

const LIMITS: Limit[] = [
  { key: 'emaGapMin', label: 'Min', hint: 'Skip the crosses of flat, tangled EMAs' },
  { key: 'emaGapMax', label: 'Max', hint: 'Skip a cross after a strong move against' },
];

const MAX_GAP = 500;

const validGap = (value: number): boolean => value > 0 && value <= MAX_GAP && Math.round(value * 10) / 10 === value;
const pipsText = (value: number | null): string => (value === null ? 'none' : `${value} ${value === 1 ? 'pip' : 'pips'}`);

// Spec 107: the limits of the EMA gap a swing signal needs; an empty field is no limit.
export function EmaGapSection({ min, max, fast, slow, onChange }: EmaGapSectionProps) {
  const [error, setError] = useState<{ key: GapKey; text: string } | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const stored: Record<GapKey, number | null> = { emaGapMin: min, emaGapMax: max };

  const handleBlur = (limit: Limit, raw: string) => {
    const value = raw.trim() === '' ? null : Number(raw);
    if (value === stored[limit.key]) return;
    const next = { ...stored, [limit.key]: value };
    const refused = value !== null && !validGap(value) ? `${limit.label}: above 0, up to ${MAX_GAP}, with one decimal at most (empty for no limit)`
      : next.emaGapMin !== null && next.emaGapMax !== null && next.emaGapMax < next.emaGapMin ? 'Max must be at least Min' : null;
    setError(refused ? { key: limit.key, text: refused } : null);
    setResetKey(k => k + 1);
    if (!refused) onChange(`EMA gap ${limit.label.toLowerCase()}`, pipsText(value), { [limit.key]: value });
  };

  return (
    <Section title="EMA gap" accent="neutral">
      {LIMITS.map(limit => (
        <Row key={limit.key} label={limit.label} hint={limit.hint} htmlFor={`gap-${limit.key}`}>
          <span className={styles.field}>
            <NumberInput
              key={`${limit.key}-${stored[limit.key]}-${resetKey}`}
              id={`gap-${limit.key}`}
              size="sm"
              unit="pips"
              placeholder="none"
              defaultValue={stored[limit.key] ?? ''}
              invalid={error?.key === limit.key}
              onBlur={e => handleBlur(limit, e.target.value)}
            />
          </span>
        </Row>
      ))}
      {error
        ? <Hint tone="error">{error.text}</Hint>
        : <Hint>{`The largest distance between EMA ${fast} and EMA ${slow} on H1 from the previous cross to the entry cross, on the side against the trade. Empty: no limit. A pip is 0.01 on JPY pairs, 0.0001 on the rest.`}</Hint>}
    </Section>
  );
}
