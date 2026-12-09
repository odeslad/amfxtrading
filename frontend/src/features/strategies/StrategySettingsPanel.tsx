import { useState } from 'react';
import { ConfirmDialog, Hint, Row, Section, Select, SidePanel } from '../../shared/ui';
import { errorMessage } from '../../lib/api';
import type { Strategy, StrategySettings, UseStrategies } from '../../lib/useStrategies';
import { TARGETS } from '../watchlist/watchlistFormat';
import {
  PAUSE_FROM_OPTIONS, PAUSE_TO_OPTIONS, SPREAD_RATIO_OPTIONS, SPREAD_WINDOW_OPTIONS, clockLabel, ratioLabel, targetLabel,
} from '../engine/engineOptions';
import { TP_CASES } from './tpCase';
import { EmaPeriodsSection } from './EmaPeriodsSection';
import styles from './VariantsPanel.module.css';

interface StrategySettingsPanelProps {
  open: boolean;
  onClose: () => void;
  strategy: Strategy;
  api: UseStrategies;
}

interface PendingChange {
  label: string;
  text: string;
  patch: Partial<StrategySettings>;
  description: string;
}

const APPLIES_TO_ALL = 'Applies to every engine account from its next signal, and recomputes the watchlist and its Stats.';
const RECOMPUTES = 'Applies to the watchlist and every engine account from the next M5 close, and recomputes the stored watchlist days and their Stats.';

// Spec 095: the strategy's own settings, apart from its variants; every change is confirmed,
// as it moves every engine account and the backtest at once.
export function StrategySettingsPanel({ open, onClose, strategy, api }: StrategySettingsPanelProps) {
  const [pending, setPending] = useState<PendingChange | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { settings } = strategy;

  const ask = (label: string, text: string, patch: Partial<StrategySettings>, description = APPLIES_TO_ALL) => setPending({ label, text, patch, description });
  const handleConfirm = () => {
    if (!pending) return;
    setError(null);
    api.saveSettings(strategy.id, { ...settings, ...pending.patch }).catch((err: unknown) => setError(errorMessage(err, 'Could not save')));
    setPending(null);
  };

  return (
    <SidePanel open={open} title={`${strategy.name} · settings`} onClose={onClose} width="wide">
      <div className={styles.body}>
        <EmaPeriodsSection periods={settings} recompute={strategy.recompute} onChange={(label, text, patch) => ask(label, text, patch, RECOMPUTES)} />
        <Section title="Take profit · by the D1 trend" accent="neutral">
          {TP_CASES.map(c => (
            <Row key={c.case} label={c.label} hint={c.example} htmlFor={`tp-${c.case}`}>
              <Select
                id={`tp-${c.case}`}
                size="sm"
                value={settings[c.key]}
                onChange={e => { const tp = Number(e.target.value); ask(c.label, targetLabel(tp), { [c.key]: tp }); }}
              >
                {TARGETS.map(t => <option key={t} value={t}>{targetLabel(t)}</option>)}
              </Select>
            </Row>
          ))}
          <Hint>Sells mirror it. Off: exit by stop, next signal or 22:45.</Hint>
        </Section>

        <Section title="Session" accent="neutral">
          <Row label="Pause from" htmlFor="strategy-pause-from">
            <Select id="strategy-pause-from" size="sm" value={settings.pauseFrom} onChange={e => { const v = Number(e.target.value); ask('Pause from', clockLabel(v), { pauseFrom: v }); }}>
              {PAUSE_FROM_OPTIONS.map(m => <option key={m} value={m}>{clockLabel(m)}</option>)}
            </Select>
          </Row>
          <Row label="Pause to" htmlFor="strategy-pause-to">
            <Select id="strategy-pause-to" size="sm" value={settings.pauseTo} onChange={e => { const v = Number(e.target.value); ask('Pause to', clockLabel(v), { pauseTo: v }); }}>
              {PAUSE_TO_OPTIONS.map(m => <option key={m} value={m}>{clockLabel(m)}</option>)}
            </Select>
          </Row>
          <Row label="Spread filter" htmlFor="strategy-spread">
            <Select id="strategy-spread" size="sm" value={settings.spreadRatio} onChange={e => { const v = Number(e.target.value); ask('Spread filter', ratioLabel(v), { spreadRatio: v }); }}>
              {SPREAD_RATIO_OPTIONS.map(r => <option key={r} value={r}>{ratioLabel(r)}</option>)}
            </Select>
          </Row>
          <Row label="Spread window" htmlFor="strategy-window">
            <Select id="strategy-window" size="sm" value={settings.spreadWindow} onChange={e => { const v = Number(e.target.value); ask('Spread window', `${v} min`, { spreadWindow: v }); }}>
              {SPREAD_WINDOW_OPTIONS.map(w => <option key={w} value={w}>{w} min</option>)}
            </Select>
          </Row>
          <Hint>The spread filter only applies to the engine; the watchlist has no spread history.</Hint>
        </Section>
        {error && <Hint tone="error">{error}</Hint>}
      </div>
      <ConfirmDialog
        open={pending !== null}
        title={pending ? `Change ${pending.label} to ${pending.text}?` : ''}
        description={pending?.description ?? ''}
        confirmLabel="Apply"
        tone="primary"
        onConfirm={handleConfirm}
        onCancel={() => setPending(null)}
      />
    </SidePanel>
  );
}
