import { Chip } from '../Chip/Chip';
import { LinkButton } from '../LinkButton/LinkButton';
import { pairsOnCount } from './pairsOnCount';
import styles from './PairPicker.module.css';

export interface PairPickerProps {
  pairs: string[];
  pairsOff: string[];
  onChange: (pairsOff: string[]) => void;
  title?: string;
  emptyText?: string;
}

export function PairPicker({ pairs, pairsOff, onChange, title, emptyText = 'No active pairs' }: PairPickerProps) {
  const sorted = [...pairs].sort((a, b) => a.localeCompare(b));
  const toggle = (pair: string) =>
    onChange(pairsOff.includes(pair) ? pairsOff.filter(p => p !== pair) : [...pairsOff, pair]);

  if (pairs.length === 0) return <span className={styles.count}>{emptyText}</span>;

  return (
    <div className={styles.picker}>
      <div className={styles.bar}>
        {title && <span className={styles.title}>{title}</span>}
        <span className={styles.count}>{pairsOnCount(pairs, pairsOff)} of {pairs.length} on</span>
        <LinkButton onClick={() => onChange([])}>All</LinkButton>
        <LinkButton onClick={() => onChange(sorted)}>None</LinkButton>
      </div>
      <div className={styles.chips}>
        {sorted.map(pair => (
          <Chip key={pair} selected={!pairsOff.includes(pair)} aria-pressed={!pairsOff.includes(pair)} onClick={() => toggle(pair)}>{pair}</Chip>
        ))}
      </div>
    </div>
  );
}
