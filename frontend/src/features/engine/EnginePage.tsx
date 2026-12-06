import { Tabs, type TabItem } from '../../shared/ui';
import { EngineSettings } from './EngineSettings';
import styles from './EnginePage.module.css';

type EngineTab = 'settings';

const TABS: TabItem<EngineTab>[] = [{ id: 'settings', label: 'Settings' }];

// Spec 077: the Engine section; its Status tab comes in a later spec.
export function EnginePage() {
  return (
    <div className={styles.page}>
      <Tabs tabs={TABS} active="settings" onChange={() => {}} label="Engine" />
      <EngineSettings />
    </div>
  );
}
