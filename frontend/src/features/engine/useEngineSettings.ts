import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, apiSend } from '../../lib/api';
import { addToast } from '../../lib/toast';

// Spec 077: the engine's settings, one for everyone; every change is saved at once.

export interface EngineSettings {
  on: boolean;
  brokers: string[];
  fromHour: number;
  target: number;
  spreadSaving: boolean;
  magic: number;
  riskPct: number;
}

export type EngineSettingsChange = Partial<Pick<EngineSettings, 'on' | 'brokers' | 'fromHour' | 'target' | 'spreadSaving'>>;

export interface UseEngineSettings {
  settings: EngineSettings | null;
  change: (next: EngineSettingsChange) => void;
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

  const change = useCallback((next: EngineSettingsChange) => {
    const current = latest.current;
    if (!current) return;
    const updated = { ...current, ...next };
    latest.current = updated;
    setSettings(updated);
    const { on, brokers, fromHour, target, spreadSaving } = updated;
    apiSend<EngineSettings>('/engine/settings', 'PUT', { on, brokers, fromHour, target, spreadSaving })
      .then(result => { saved.current = result; })
      .catch(() => {
        addToast('Engine settings not saved', 'error');
        latest.current = saved.current;
        setSettings(saved.current);
      });
  }, []);

  return { settings, change };
}
