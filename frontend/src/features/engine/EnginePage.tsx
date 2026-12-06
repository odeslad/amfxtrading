import { useSearchParams } from 'react-router-dom';
import { Tabs, type TabItem } from '../../shared/ui';
import { EngineSettings } from './EngineSettings';
import { EngineStats } from './stats/EngineStats';
import styles from './EnginePage.module.css';

type EngineTab = 'settings' | 'stats';

const TABS: TabItem<EngineTab>[] = [
  { id: 'settings', label: 'Settings' },
  { id: 'stats', label: 'Stats' },
];

// Spec 077 + 083: the Engine section, its settings and its stats.
export function EnginePage() {
  const [params, setParams] = useSearchParams();
  const tab: EngineTab = params.get('tab') === 'stats' ? 'stats' : 'settings';
  const select = (next: EngineTab) => setParams(next === 'settings' ? {} : { tab: next }, { replace: true });

  return (
    <div className={styles.page}>
      <Tabs tabs={TABS} active={tab} onChange={select} label="Engine" />
      {tab === 'settings' ? <EngineSettings /> : <EngineStats />}
    </div>
  );
}
