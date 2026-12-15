import { Button, type ButtonProps } from '../../shared/ui';
import type { TieAnswer } from './backtestPositions';
import styles from './BacktestTieDialog.module.css';

export interface TieChoice {
  value: TieAnswer;
  label: string;
  variant: ButtonProps['variant'];
}

interface BacktestTieDialogProps {
  title: string;
  description: string;
  choices: TieChoice[];
  onAnswer: (answer: TieAnswer) => void;
}

// One M5 candle cannot say what happened first: only the operator knows.
export function BacktestTieDialog({ title, description, choices, onAnswer }: BacktestTieDialogProps) {
  return (
    <div className={styles.backdrop}>
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-label={title}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.description}>{description}</p>
        <div className={styles.actions}>
          {choices.map(choice => (
            <Button key={choice.value} variant={choice.variant} onClick={() => onAnswer(choice.value)}>{choice.label}</Button>
          ))}
        </div>
      </div>
    </div>
  );
}
