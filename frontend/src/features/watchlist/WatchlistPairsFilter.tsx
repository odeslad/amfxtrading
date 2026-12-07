import { useState } from 'react';
import { Button, FilterPanel, PairPicker, pairsOnCount } from '../../shared/ui';
import styles from './WatchlistPage.module.css';

export type PairsOff = Record<string, string[]>;

interface WatchlistPairsFilterProps {
  pairsByBroker: Record<string, string[]>;
  pairsOff: PairsOff;
  onChange: (next: PairsOff) => void;
}

// Spec 087: the pairs turned off per broker, kept on the device; their rows leave the list.
export function WatchlistPairsFilter({ pairsByBroker, pairsOff, onChange }: WatchlistPairsFilterProps) {
  const [open, setOpen] = useState(false);
  const brokers = Object.keys(pairsByBroker).sort((a, b) => a.localeCompare(b));
  const total = brokers.reduce((sum, b) => sum + pairsByBroker[b].length, 0);
  const on = brokers.reduce((sum, b) => sum + pairsOnCount(pairsByBroker[b], pairsOff[b] ?? []), 0);
  const filtering = on < total;

  const setBroker = (broker: string, off: string[]) => onChange({ ...pairsOff, [broker]: off });
  const reset = () => onChange(Object.fromEntries(Object.entries(pairsOff).filter(([b]) => !brokers.includes(b))));

  return (
    <>
      <span className={styles.field}>
        <span className={styles.label}>Pairs</span>
        <Button size="sm" variant="outlined" className={filtering ? styles.pairsActive : undefined} onClick={() => setOpen(true)} aria-haspopup="dialog">
          {filtering ? `${on}/${total}` : 'All'}
        </Button>
      </span>
      <FilterPanel open={open} title="Pairs" onClose={() => setOpen(false)} onReset={reset}>
        <div className={styles.pairsPanel}>
          {brokers.map(b => (
            <PairPicker key={b} title={b} pairs={pairsByBroker[b]} pairsOff={pairsOff[b] ?? []} onChange={off => setBroker(b, off)} />
          ))}
        </div>
      </FilterPanel>
    </>
  );
}
