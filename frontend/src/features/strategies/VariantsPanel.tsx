import { useState } from 'react';
import { Button, Hint, PairPicker, Row, Section, Select, SidePanel, TextInput } from '../../shared/ui';
import { errorMessage } from '../../lib/api';
import { SWING_ID, type Strategy, type UseStrategies, type Variant, type VariantInput } from '../../lib/useStrategies';
import { FROM_HOURS, hourLabel } from '../watchlist/watchlistFormat';
import { variantText } from './strategyRules';
import { CROSSES } from './crosses';
import styles from './VariantsPanel.module.css';

interface VariantsPanelProps {
  open: boolean;
  onClose: () => void;
  strategy: Strategy;
  variantId: number;
  onVariant: (id: number) => void;
  api: UseStrategies;
}

const inputOf = (v: Variant): VariantInput => ({ name: v.name, fromHour: v.fromHour, pairs: v.pairs });

// Spec 093 + 095: edits the strategy's variants (name, From, pairs); every change is saved at once.
// Spec 100: a swing variant is a name and its pairs, with no From hour.
export function VariantsPanel({ open, onClose, strategy, variantId, onVariant, api }: VariantsPanelProps) {
  const [error, setError] = useState<string | null>(null);
  const variant = strategy.variants.find(v => v.id === variantId) ?? strategy.variants[0];
  const isSwing = strategy.id === SWING_ID;

  const run = (work: Promise<unknown>) => {
    setError(null);
    work.catch((err: unknown) => setError(errorMessage(err, 'Could not save')));
  };
  const change = (patch: Partial<VariantInput>) => run(api.updateVariant(strategy.id, variant.id, { ...inputOf(variant), ...patch }));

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
              {strategy.variants.map(v => <option key={v.id} value={v.id}>{variantText(v, !isSwing)}</option>)}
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
          {!isSwing && (
            <Row label="From" hint="Signals before this hour are not counted" htmlFor="variant-from">
              <Select id="variant-from" size="sm" value={variant.fromHour} onChange={e => change({ fromHour: Number(e.target.value) })}>
                {FROM_HOURS.map(hour => <option key={hour} value={hour}>{hourLabel(hour)}</option>)}
              </Select>
            </Row>
          )}
          <Row label="Traded by">
            <span className={styles.accounts}>{variant.accounts.length ? variant.accounts.join(', ') : 'No account'}</span>
          </Row>
          <PairPicker
            title="Pairs · every broker"
            pairs={CROSSES}
            pairsOff={CROSSES.filter(p => !variant.pairs.includes(p))}
            onChange={off => change({ pairs: CROSSES.filter(p => !off.includes(p)) })}
          />
          <Hint>{isSwing ? 'No From hour and no pause: a swing trade runs across days.' : 'An account trades the chosen pairs its broker has.'}</Hint>
          <div className={styles.actions}>
            <Button variant="outlined" size="sm" onClick={handleNew}>New variant</Button>
            <Button variant="danger" size="sm" onClick={handleDelete} disabled={strategy.variants.length < 2}>Delete</Button>
          </div>
          {error && <Hint tone="error">{error}</Hint>}
        </Section>
      </div>
    </SidePanel>
  );
}
