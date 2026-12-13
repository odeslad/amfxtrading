import { useState } from 'react';
import { ConfirmDialog, Hint, Row, Section, Segmented, Select, SidePanel, type SegmentOption } from '../../shared/ui';
import { errorMessage } from '../../lib/api';
import { SWING_ID, type StopPlacement, type Strategy, type StrategySettings, type UseStrategies } from '../../lib/useStrategies';
import { TARGETS } from '../watchlist/watchlistFormat';
import {
  PAUSE_FROM_OPTIONS, PAUSE_TO_OPTIONS, SPREAD_RATIO_OPTIONS, SPREAD_WINDOW_OPTIONS, clockLabel, ratioLabel, targetLabel,
} from '../engine/engineOptions';
import { TP_CASES } from './tpCase';
import { EmaPeriodsSection } from './EmaPeriodsSection';
import { EmaGapSection } from './EmaGapSection';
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
const SWING_RECOMPUTES = 'Recomputes every swing trade and its Stats (about a minute); the watchlist reloads when it ends.';
const SWING_KEPT = 'Saved with the strategy. The swing trades shown here do not change.';
// Spec 100: Swing takes its trend's side only, so it has the two "with" TPs.
const SWING_TP_CASES = [
  { case: 'with_strong', key: 'tpWithStrong', label: 'Strong trend', example: 'D1 strongly bullish or bearish' },
  { case: 'with_normal', key: 'tpWithNormal', label: 'Normal trend', example: 'D1 bullish or bearish' },
] as const;
// Spec 106: where a swing signal's stop goes.
const STOP_OPTIONS: SegmentOption<StopPlacement>[] = [
  { value: 'candle', label: 'Candle' },
  { value: 'ema', label: 'EMA' },
];
const STOP_LABEL: Record<StopPlacement, string> = { candle: 'Candle', ema: 'EMA' };
const stopHint = (placement: StopPlacement, fast: number): string => (placement === 'ema'
  ? `EMA: the value of EMA ${fast} at its last valley before the cross (at its peak, for a sell). Closer than the candles: more R per trade, more stops.`
  : `Candle: the lowest low of the five H1 candles centred on the last valley of EMA ${fast} before the cross: its candle, two before and two after (the highest high around its peak, for a sell).`);
const RECOMPUTES = 'Applies to the watchlist and every engine account from the next M5 close, and recomputes the stored watchlist days and their Stats.';

// Spec 095: the strategy's own settings, apart from its variants; every change is confirmed,
// as it moves every engine account and the backtest at once.
export function StrategySettingsPanel({ open, onClose, strategy, api }: StrategySettingsPanelProps) {
  const [pending, setPending] = useState<PendingChange | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { settings } = strategy;
  const isSwing = strategy.id === SWING_ID;
  const tpCases = isSwing ? SWING_TP_CASES : TP_CASES;
  const tpNote = isSwing ? SWING_RECOMPUTES : APPLIES_TO_ALL;
  const spreadNote = isSwing ? SWING_KEPT : APPLIES_TO_ALL;
  const stopPlacement = settings.stopPlacement ?? 'candle';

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
        <EmaPeriodsSection periods={settings} recompute={strategy.recompute} swing={isSwing} onChange={(label, text, patch) => ask(label, text, patch, isSwing ? SWING_RECOMPUTES : RECOMPUTES)} />
        {isSwing && (
          <EmaGapSection
            min={settings.emaGapMin ?? null}
            max={settings.emaGapMax ?? null}
            fast={settings.h1Fast}
            slow={settings.h1Slow}
            onChange={(label, text, patch) => ask(label, text, patch, SWING_RECOMPUTES)}
          />
        )}
        {isSwing && (
          <Section title="Stop" accent="neutral">
            <Row label="Placement" hint="Where a signal's stop goes">
              <Segmented
                label="Stop placement"
                size="sm"
                options={STOP_OPTIONS}
                value={stopPlacement}
                onChange={placement => { if (placement !== stopPlacement) ask('stop placement', STOP_LABEL[placement], { stopPlacement: placement }, SWING_RECOMPUTES); }}
              />
            </Row>
            <Hint>{stopHint(stopPlacement, settings.h1Fast)}</Hint>
          </Section>
        )}
        <Section title="Take profit · by the D1 trend" accent="neutral">
          {tpCases.map(c => (
            <Row key={c.case} label={c.label} hint={c.example} htmlFor={`tp-${c.case}`}>
              <Select
                id={`tp-${c.case}`}
                size="sm"
                value={settings[c.key]}
                onChange={e => { const tp = Number(e.target.value); ask(c.label, targetLabel(tp), { [c.key]: tp }, tpNote); }}
              >
                {TARGETS.map(t => <option key={t} value={t}>{targetLabel(t)}</option>)}
              </Select>
            </Row>
          ))}
          <Hint>{isSwing ? 'Off: exit by stop or by the H1 EMA only.' : 'Sells mirror it. Off: exit by stop, next signal or 22:45.'}</Hint>
        </Section>

        <Section title={isSwing ? 'Spread filter' : 'Session'} accent="neutral">
          {!isSwing && (
          <>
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
          </>
          )}
          <Row label="Spread filter" htmlFor="strategy-spread">
            <Select id="strategy-spread" size="sm" value={settings.spreadRatio} onChange={e => { const v = Number(e.target.value); ask('Spread filter', ratioLabel(v), { spreadRatio: v }, spreadNote); }}>
              {SPREAD_RATIO_OPTIONS.map(r => <option key={r} value={r}>{ratioLabel(r)}</option>)}
            </Select>
          </Row>
          <Row label="Spread window" htmlFor="strategy-window">
            <Select id="strategy-window" size="sm" value={settings.spreadWindow} onChange={e => { const v = Number(e.target.value); ask('Spread window', `${v} min`, { spreadWindow: v }, spreadNote); }}>
              {SPREAD_WINDOW_OPTIONS.map(w => <option key={w} value={w}>{w} min</option>)}
            </Select>
          </Row>
          <Hint>{isSwing ? 'The spread filter is kept for the engine; the swing trades shown here are computed without it.' : 'The spread filter only applies to the engine; the watchlist has no spread history.'}</Hint>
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
