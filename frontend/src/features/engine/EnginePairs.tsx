import { Chip, LinkButton } from '../../shared/ui';
import { pairsOnCount } from './engineOptions';
import styles from './EngineSettings.module.css';

interface EnginePairsProps {
  pairs: string[];
  pairsOff: string[];
  onChange: (pairsOff: string[]) => void;
}

// Spec 086: the broker's active pairs; a pair turned off has its signals skipped by the engine.
export function EnginePairs({ pairs, pairsOff, onChange }: EnginePairsProps) {
  const sorted = [...pairs].sort((a, b) => a.localeCompare(b));
  const toggle = (pair: string) =>
    onChange(pairsOff.includes(pair) ? pairsOff.filter(p => p !== pair) : [...pairsOff, pair]);

  if (pairs.length === 0) return <span className={styles.pairsCount}>No active pairs on this broker</span>;

  return (
    <div className={styles.pairs}>
      <div className={styles.pairsBar}>
        <span className={styles.pairsCount}>{pairsOnCount(pairs, pairsOff)} of {pairs.length} on</span>
        <LinkButton onClick={() => onChange([])}>All</LinkButton>
        <LinkButton onClick={() => onChange(sorted)}>None</LinkButton>
      </div>
      <div className={styles.pairsChips}>
        {sorted.map(pair => (
          <Chip key={pair} selected={!pairsOff.includes(pair)} aria-pressed={!pairsOff.includes(pair)} onClick={() => toggle(pair)}>{pair}</Chip>
        ))}
      </div>
    </div>
  );
}
