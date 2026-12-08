import { useState, type ReactNode } from 'react';
import { LinkButton, Select } from '../../shared/ui';
import type { Strategy } from '../../lib/useStrategies';
import { pauseText, spreadText } from './strategyRules';
import styles from './StrategyBar.module.css';

interface StrategyBarProps {
  strategies: Strategy[];
  strategy: Strategy;
  onStrategy: (id: string) => void;
  children?: ReactNode;
}

// Spec 093: the strategy the desk reads, its fixed rules as a legend and the variant picker.
export function StrategyBar({ strategies, strategy, onStrategy, children }: StrategyBarProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const legend = [...strategy.legend, `Pause ${pauseText(strategy.settings)}`, `Spread ${spreadText(strategy.settings)}`];

  return (
    <div className={styles.bar}>
      <Select size="sm" aria-label="Strategy" value={strategy.id} onChange={e => onStrategy(e.target.value)}>
        {strategies.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </Select>
      <span className={styles.rulesLink}>
        <LinkButton onClick={() => setRulesOpen(open => !open)}>{rulesOpen ? 'Hide rules' : 'Rules'}</LinkButton>
      </span>
      <div className={`${styles.legend} ${rulesOpen ? styles.open : ''}`}>
        {legend.map(item => <span key={item} className={styles.chip}>{item}</span>)}
      </div>
      <div className={styles.picker}>{children}</div>
    </div>
  );
}
