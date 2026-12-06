import { useSearchParams } from 'react-router-dom';
import { Hint, Loading, Section, StatusDot, Toggle } from '../../shared/ui';
import { useEngineSettings } from './useEngineSettings';
import { EngineAccountsTable } from './EngineAccountsTable';
import { EngineAccountSettings } from './EngineAccountSettings';
import { EngineLog } from './EngineLog';
import styles from './EngineSettings.module.css';

// Spec 077 + 082: Desk › Engine. The master switch, the accounts in short and the chosen one's settings.
export function EngineSettings() {
  const { settings, setMaster, changeAccount } = useEngineSettings();
  const [params, setParams] = useSearchParams();

  if (!settings) return <Loading />;

  const chosen = settings.accounts.find(a => a.broker === params.get('account')) ?? settings.accounts[0] ?? null;
  const choose = (broker: string) => setParams({ account: broker }, { replace: true });

  const header = (
    <span className={styles.state}>
      <StatusDot state={settings.on ? 'ok' : 'off'} label={settings.on ? 'Engine on' : 'Engine off'} />
      Engine {settings.on ? 'on' : 'off'}
    </span>
  );

  return (
    <div className={styles.page}>
      <Section title={header} description="Master switch: off stops every account at once" accent="orange" actions={<Toggle checked={settings.on} onChange={setMaster} label="Engine on/off" />} />
      <div className={styles.accounts}>
        <div className={styles.list}>
          <Section title="Accounts" description="Pick an account to change its settings" flush>
            <EngineAccountsTable accounts={settings.accounts} chosen={chosen?.broker ?? null} onChoose={choose} />
          </Section>
        </div>
        {chosen && (
          <div className={styles.detail}>
            <EngineAccountSettings account={chosen} onChange={change => changeAccount(chosen.broker, change)} />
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
