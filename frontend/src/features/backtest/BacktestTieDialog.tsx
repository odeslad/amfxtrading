import { Button } from '../../shared/ui';
import styles from './BacktestTieDialog.module.css';

interface BacktestTieDialogProps {
  title: string;
  description: string;
  slLabel: string;
  tpLabel: string;
  onAnswer: (first: 'sl' | 'tp') => void;
}

// One M5 candle touched the SL and the TP: only the operator knows which came first.
export function BacktestTieDialog({ title, description, slLabel, tpLabel, onAnswer }: BacktestTieDialogProps) {
  return (
    <div className={styles.backdrop}>
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-label={title}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.description}>{description}</p>
        <div className={styles.actions}>
          <Button variant="sell" onClick={() => onAnswer('sl')}>{slLabel}</Button>
          <Button variant="buy" onClick={() => onAnswer('tp')}>{tpLabel}</Button>
        </div>
      </div>
    </div>
  );
}
