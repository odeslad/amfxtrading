import { useState } from 'react';
import { Button, Hint, PairPicker, Row, Section, Select, SidePanel, TextInput } from '../../shared/ui';
import { errorMessage } from '../../lib/api';
import { isBrokerVisible, useVisibility } from '../../lib/visibility';
import type { Strategy, StrategySettings, UseStrategies, Variant, VariantInput } from '../../lib/useStrategies';
import { FROM_HOURS, hourLabel, TARGETS } from '../watchlist/watchlistFormat';
import {
  PAUSE_FROM_OPTIONS, PAUSE_TO_OPTIONS, SPREAD_RATIO_OPTIONS, SPREAD_WINDOW_OPTIONS, clockLabel, ratioLabel, targetLabel,
} from '../engine/engineOptions';
import { variantText } from './strategyRules';
import styles from './VariantsPanel.module.css';

interface VariantsPanelProps {
  open: boolean;
  onClose: () => void;
  strategy: Strategy;
  variantId: number;
  onVariant: (id: number) => void;
  api: UseStrategies;
}

const inputOf = (v: Variant): VariantInput => ({ name: v.name, fromHour: v.fromHour, target: v.target, pairsOff: v.pairsOff });

// Spec 093: edits the strategy's variants and settings; every change is saved at once.
export function VariantsPanel({ open, onClose, strategy, variantId, onVariant, api }: VariantsPanelProps) {
  const visibility = useVisibility();
  const [error, setError] = useState<string | null>(null);
  const variant = strategy.variants.find(v => v.id === variantId) ?? strategy.variants[0];
  const brokers = Object.keys(visibility.activeSymbols).filter(b => isBrokerVisible(visibility, b)).sort();

  const run = (work: Promise<unknown>) => {
    setError(null);
    work.catch((err: unknown) => setError(errorMessage(err, 'Could not save')));
  };
  const change = (patch: Partial<VariantInput>) => run(api.updateVariant(strategy.id, variant.id, { ...inputOf(variant), ...patch }));
  const changeSettings = (patch: Partial<StrategySettings>) => run(api.saveSettings(strategy.id, { ...strategy.settings, ...patch }));

  const handleNew = () => run(api.createVariant(strategy.id, { ...inputOf(variant), name: `${variant.name} copy` }).then(onVariant));
  const handleDelete = () => {
    setError(null);
    api.deleteVariant(strategy.id, variant.id)
      .then(refused => {
        if (refused) setError(refused);
        else onVariant(strategy.variants.find(v => v.id !== variant.id)?.id ?? variant.id);
      })
      .catch((err: unknown) => setError(errorMessage(err, 'Could not delete')));
  };

  return (
    <SidePanel open={open} title={`${strategy.name} · variants`} onClose={onClose} width="wide">
      <div className={styles.body}>
        <Section title="Variant" accent="orange">
          <Row label="Variant" htmlFor="variant-pick">
            <Select id="variant-pick" size="sm" value={variant.id} onChange={e => onVariant(Number(e.target.value))}>
              {strategy.variants.map(v => <option key={v.id} value={v.id}>{variantText(v)}</option>)}
            </Select>
          </Row>
          <Row label="Name" htmlFor="variant-name">
            <TextInput
              key={variant.id}
              id="variant-name"
              size="sm"
              defaultValue={variant.name}
              onBlur={e => { const name = e.target.value.trim(); if (name && name !== variant.name) change({ name }); }}
            />
          </Row>
          <Row label="From" hint="Signals before this hour are not counted" htmlFor="variant-from">
            <Select id="variant-from" size="sm" value={variant.fromHour} onChange={e => change({ fromHour: Number(e.target.value) })}>
              {FROM_HOURS.map(hour => <option key={hour} value={hour}>{hourLabel(hour)}</option>)}
            </Select>
          </Row>
          <Row label="Target" hint="Off: exit by stop, next signal or 22:45" htmlFor="variant-target">
            <Select id="variant-target" size="sm" value={variant.target} onChange={e => change({ target: Number(e.target.value) })}>
              {TARGETS.map(target => <option key={target} value={target}>{targetLabel(target)}</option>)}
            </Select>
          </Row>
          <Row label="Traded by">
            <span className={styles.accounts}>{variant.accounts.length ? variant.accounts.join(', ') : 'No account'}</span>
          </Row>
          <div className={styles.pairs}>
          {brokers.map(broker => (
            <PairPicker
              key={broker}
              title={`${broker} · pairs`}
              pairs={visibility.activeSymbols[broker] ?? []}
              pairsOff={variant.pairsOff[broker] ?? []}
              onChange={pairsOff => change({ pairsOff: { ...variant.pairsOff, [broker]: pairsOff } })}
            />
          ))}
          </div>
          <div className={styles.actions}>
            <Button variant="outlined" size="sm" onClick={handleNew}>New variant</Button>
            <Button variant="danger" size="sm" onClick={handleDelete} disabled={strategy.variants.length < 2}>Delete</Button>
          </div>
          {error && <Hint tone="error">{error}</Hint>}
        </Section>

        <Section title="Strategy settings" accent="neutral">
          <Row label="Pause from" htmlFor="strategy-pause-from">
            <Select id="strategy-pause-from" size="sm" value={strategy.settings.pauseFrom} onChange={e => changeSettings({ pauseFrom: Number(e.target.value) })}>
              {PAUSE_FROM_OPTIONS.map(m => <option key={m} value={m}>{clockLabel(m)}</option>)}
            </Select>
          </Row>
          <Row label="Pause to" htmlFor="strategy-pause-to">
            <Select id="strategy-pause-to" size="sm" value={strategy.settings.pauseTo} onChange={e => changeSettings({ pauseTo: Number(e.target.value) })}>
              {PAUSE_TO_OPTIONS.map(m => <option key={m} value={m}>{clockLabel(m)}</option>)}
            </Select>
          </Row>
          <Row label="Spread filter" htmlFor="strategy-spread">
            <Select id="strategy-spread" size="sm" value={strategy.settings.spreadRatio} onChange={e => changeSettings({ spreadRatio: Number(e.target.value) })}>
              {SPREAD_RATIO_OPTIONS.map(r => <option key={r} value={r}>{ratioLabel(r)}</option>)}
            </Select>
          </Row>
          <Row label="Spread window" htmlFor="strategy-window">
            <Select id="strategy-window" size="sm" value={strategy.settings.spreadWindow} onChange={e => changeSettings({ spreadWindow: Number(e.target.value) })}>
              {SPREAD_WINDOW_OPTIONS.map(w => <option key={w} value={w}>{w} min</option>)}
            </Select>
          </Row>
          <Hint>The spread filter only applies to the engine; the watchlist has no spread history.</Hint>
        </Section>
      </div>
    </SidePanel>
  );
}
