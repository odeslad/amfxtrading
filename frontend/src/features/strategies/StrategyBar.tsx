import { useState, type ReactNode } from 'react';
import { IconButton, LinkButton, Select } from '../../shared/ui';
import { IconSettings } from '../../shared/ui/icons';
import { targetLabel } from '../engine/engineOptions';
import { TP_CASES } from './tpCase';
import { SWING_ID, type Strategy } from '../../lib/useStrategies';
import { pauseText, spreadText } from './strategyRules';
import styles from './StrategyBar.module.css';

interface StrategyBarProps {
  strategies: Strategy[];
  strategy: Strategy;
  onStrategy: (id: string) => void;
  onSettings: () => void;
  children?: ReactNode;
}

// Spec 093: the strategy the desk reads, its fixed rules as a legend and the variant picker.
export function StrategyBar({ strategies, strategy, onStrategy, onSettings, children }: StrategyBarProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const tps = TP_CASES.map(c => targetLabel(strategy.settings[c.key])).join(' / ');
  const spread = `Spread ${spreadText(strategy.settings)}`;
  // Spec 100: the Swing legend already names its own EMAs and TPs; it has no pause.
  const legend = strategy.id === SWING_ID ? [...strategy.legend, spread] : [...strategy.legend, `D1 EMA ${strategy.settings.d1Fast} / ${strategy.settings.d1Slow}`, `TP ${tps}`, `Pause ${pauseText(strategy.settings)}`, spread];

  return (
    <div className={styles.bar}>
      <Select size="sm" aria-label="Strategy" value={strategy.id} onChange={e => onStrategy(e.target.value)}>
        {strategies.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </Select>
      <IconButton icon={<IconSettings />} label="Strategy settings" onClick={onSettings} />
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
