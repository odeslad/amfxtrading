import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, apiSend } from '../../lib/api';
import { addToast } from '../../lib/toast';

// Spec 077 + 082: the master switch and each account's settings; every change is saved at once.

export interface AccountSettings {
  broker: string;
  on: boolean;
  fromHour: number;
  target: number;
  spreadSaving: boolean;
  riskPct: number;
  pauseFrom: number;
  pauseTo: number;
  spreadRatio: number;
  spreadWindow: number;
  pairsOff: string[];
}

export interface EngineSettings {
  on: boolean;
  magic: number;
  accounts: AccountSettings[];
}

export type AccountChange = Partial<Omit<AccountSettings, 'broker'>>;

export interface UseEngineSettings {
  settings: EngineSettings | null;
  setMaster: (on: boolean) => void;
  changeAccount: (broker: string, change: AccountChange) => void;
}

export function useEngineSettings(): UseEngineSettings {
  const [settings, setSettings] = useState<EngineSettings | null>(null);
  const saved = useRef<EngineSettings | null>(null);
  const latest = useRef<EngineSettings | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    apiFetch<EngineSettings>('/engine/settings', { signal: ac.signal })
      .then(loaded => { saved.current = loaded; latest.current = loaded; setSettings(loaded); })
      .catch(() => {});
    return () => ac.abort();
  }, []);

  const apply = useCallback((updated: EngineSettings, save: () => Promise<unknown>) => {
    latest.current = updated;
    setSettings(updated);
    save()
      .then(() => { saved.current = latest.current; })
      .catch(() => {
        addToast('Engine settings not saved', 'error');
        latest.current = saved.current;
        setSettings(saved.current);
      });
  }, []);

  const setMaster = useCallback((on: boolean) => {
    const current = latest.current;
    if (!current) return;
    apply({ ...current, on }, () => apiSend('/engine/settings', 'PUT', { on }));
  }, [apply]);

  const changeAccount = useCallback((broker: string, change: AccountChange) => {
    const current = latest.current;
    const account = current?.accounts.find(a => a.broker === broker);
    if (!current || !account) return;
    const updated = { ...account, ...change };
    const accounts = current.accounts.map(a => (a.broker === broker ? updated : a));
    apply({ ...current, accounts }, () => apiSend(`/engine/settings/${encodeURIComponent(broker)}`, 'PUT', updated));
  }, [apply]);

  return { settings, setMaster, changeAccount };
}
