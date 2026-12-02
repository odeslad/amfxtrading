import { useState, useEffect } from 'react';
import { apiFetch } from './api';
import type { PnlMode } from '../features/journal/utils/position';

export interface DisplaySettings {
  pnlMode: PnlMode;
  hiddenAccountColumns: string[];
}

const DEFAULTS: DisplaySettings = { pnlMode: 'net', hiddenAccountColumns: [] };

export function useDisplaySettings(): DisplaySettings {
  const [settings, setSettings] = useState<DisplaySettings>(DEFAULTS);

  useEffect(() => {
    apiFetch<{ display?: Partial<DisplaySettings> }>('/settings')
      .then((data) => {
        if (data?.display) {
          setSettings({
            pnlMode: data.display.pnlMode ?? 'net',
            hiddenAccountColumns: data.display.hiddenAccountColumns ?? [],
          });
        }
      })
      .catch(() => {});
  }, []);

  return settings;
}
