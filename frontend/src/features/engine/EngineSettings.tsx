import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Hint, IconButton, Loading, Section, StatusDot, Toggle } from '../../shared/ui';
import { IconEdit } from '../../shared/ui/icons';
import { SWING_ID, useStrategies } from '../../lib/useStrategies';
import { isBrokerVisible, useVisibility } from '../../lib/visibility';
import { StrategyBar } from '../strategies/StrategyBar';
import { VariantsPanel } from '../strategies/VariantsPanel';
import { StrategySettingsPanel } from '../strategies/StrategySettingsPanel';
import { useDeskVariant } from '../strategies/useDeskVariant';
import { useEngineSettings } from './useEngineSettings';
import { EngineAccountsTable } from './EngineAccountsTable';
import { EngineAccountSettings } from './EngineAccountSettings';
import { EngineLog } from './EngineLog';
import styles from './EngineSettings.module.css';

// Spec 077 + 082 + 093: Desk › Engine. The strategy, the master switch, the accounts in short and the chosen one's settings.
export function EngineSettings() {
  const { settings, setMaster, changeAccount } = useEngineSettings();
  const strategiesApi = useStrategies();
  // Spec 100: the engine trades day trading only; Swing joins it in spec 103.
  const strategies = (strategiesApi.strategies ?? []).filter(s => s.id !== SWING_ID);
  const [strategyId, setStrategyId] = useState<string | null>(null);
  const strategy = strategies.find(s => s.id === strategyId) ?? strategies[0];
  const [deskVariant, chooseVariant] = useDeskVariant(strategy);
  const [variantsOpen, setVariantsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [params, setParams] = useSearchParams();
  const visibility = useVisibility();

  if (!settings || !strategy || !deskVariant) return <Loading />;

  const accounts = settings.accounts.filter(a => isBrokerVisible(visibility, a.broker));
  const variantOf = (broker: string) => strategy.variants.find(v => v.accounts.includes(broker));

  const chosen = accounts.find(a => a.broker === params.get('account')) ?? accounts[0] ?? null;
  const choose = (broker: string) => setParams({ account: broker }, { replace: true });

  const header = (
    <span className={styles.state}>
      <StatusDot state={settings.on ? 'ok' : 'off'} label={settings.on ? 'Engine on' : 'Engine off'} />
      Engine {settings.on ? 'on' : 'off'}
    </span>
  );

  return (
    <div className={styles.page}>
      <StrategyBar strategies={strategies} strategy={strategy} onStrategy={setStrategyId} onSettings={() => setSettingsOpen(true)}>
        <IconButton icon={<IconEdit />} label="Edit variants" onClick={() => setVariantsOpen(true)} />
      </StrategyBar>
      <StrategySettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} strategy={strategy} api={strategiesApi} />
      <VariantsPanel
        open={variantsOpen}
        onClose={() => setVariantsOpen(false)}
        strategy={strategy}
        variantId={deskVariant.id}
        onVariant={chooseVariant}
        api={strategiesApi}
      />
      <Section title={header} description="Master switch: off stops every account at once" accent="orange" actions={<Toggle checked={settings.on} onChange={setMaster} label="Engine on/off" />} />
      <div className={styles.accounts}>
        <div className={styles.list}>
          <Section title="Accounts" description="Pick an account to change its settings" flush>
            <EngineAccountsTable accounts={accounts} chosen={chosen?.broker ?? null} variantOf={variantOf} onChoose={choose} />
          </Section>
        </div>
        {chosen && (
          <div className={styles.detail}>
            <EngineAccountSettings
              account={chosen}
              variantId={variantOf(chosen.broker)?.id ?? deskVariant.id}
              variants={strategy.variants}
              onChange={change => changeAccount(chosen.broker, variantOf(chosen.broker)?.id ?? deskVariant.id, change)}
            />
          </div>
        )}
      </div>
      <Hint tone="warning" boxed title="Session rules (fixed, every account)">
        Every trade closed and every limit cancelled at 22:45 (Madrid)
      </Hint>
      <Hint>Changes are saved at once and apply to that account from its next signal. Off: no new entries; open trades keep their stop and are still closed by the exit rules.</Hint>
      <EngineLog />
    </div>
  );
}
