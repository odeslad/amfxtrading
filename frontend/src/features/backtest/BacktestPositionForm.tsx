import { Button, Field, Hint, NumberInput, Segmented, SidePanel, type SegmentOption } from '../../shared/ui';
import { pipSize, pricePrecision } from '../journal/utils/position';
import { currentR, entryPrice, modifyError, openError, rAt, type BacktestPosition, type Side } from './backtestPositions';
import { fmtR, parseSl, parseTp, type PositionFormState } from './positionForm';
import styles from './BacktestPositionForm.module.css';

interface BacktestPositionFormProps {
  form: PositionFormState | null;
  symbol: string;
  bid: number | null;
  spread: number;
  // The position being edited.
  position: BacktestPosition | null;
  onChange: (form: PositionFormState) => void;
  onSideChange: (side: Side) => void;
  onSubmit: () => void;
  onCancel: () => void;
  onClosePosition: () => void;
}

const SIDE_OPTIONS: SegmentOption<Side>[] = [
  { value: 'buy', label: 'Buy', tone: 'buy' },
  { value: 'sell', label: 'Sell', tone: 'sell' },
];

export function BacktestPositionForm({
  form, symbol, bid, spread, position, onChange, onSideChange, onSubmit, onCancel, onClosePosition,
}: BacktestPositionFormProps) {
  if (!form || bid === null || (form.mode === 'edit' && !position)) {
    return <SidePanel docked open={false} title="" onClose={onCancel}>{null}</SidePanel>;
  }

  const precision = pricePrecision(symbol);
  const pip = pipSize(symbol);
  const step = Math.pow(10, -precision);
  const sl = parseSl(form.sl);
  const tp = parseTp(form.tp);
  const side = form.mode === 'new' ? form.side : position!.side;
  const entry = form.mode === 'new' ? entryPrice(side, bid, spread) : position!.entry;
  const initialSl = form.mode === 'new' ? sl : position!.initialSl;
  const error = form.mode === 'new' ? openError(side, bid, spread, sl, tp) : modifyError(position!, bid, sl, tp);
  const pips = (price: number): string => `${(Math.abs(price - entry) / pip).toFixed(1)} pips`;
  const riskless = Math.abs(entry - initialSl) === 0;
  const rOf = (price: number): string =>
    riskless ? '' : ` · ${fmtR(rAt({ ...(position ?? { id: 0, broker: '', symbol, openInstant: 0, spread }), side, entry, initialSl, sl, tp }, price))}`;
  const title = form.mode === 'new' ? `New position · ${symbol}` : `${side === 'buy' ? 'Buy' : 'Sell'} #${form.id} · ${symbol}`;

  return (
    <SidePanel
      docked
      open
      title={title}
      onClose={onCancel}
      footer={
        <div className={styles.footer}>
          <Button variant="outlined" onClick={onCancel}>Cancel</Button>
          {form.mode === 'new'
            ? <Button variant={side} onClick={onSubmit} disabled={error !== null}>Open {side}</Button>
            : <Button variant="primary" onClick={onSubmit} disabled={error !== null}>Save</Button>}
        </div>
      }
    >
      <form className={styles.form} onSubmit={e => { e.preventDefault(); if (error === null) onSubmit(); }}>
        {form.mode === 'new' && (
          <Segmented options={SIDE_OPTIONS} value={side} onChange={onSideChange} label="Side" stretch />
        )}
        <div className={styles.readout}>
          <span className={styles.readoutLabel}>
            {form.mode === 'new' ? `Entry (price${side === 'buy' ? ` + ${(spread / pip).toFixed(1)} pips` : ''})` : 'Entry'}
          </span>
          <span className={styles.readoutValue}>{entry.toFixed(precision)}</span>
        </div>
        {form.mode === 'edit' && (
          <div className={styles.readout}>
            <span className={styles.readoutLabel}>Now</span>
            <span className={currentR(position!, bid) >= 0 ? styles.readoutGain : styles.readoutLoss}>{fmtR(currentR(position!, bid))}</span>
          </div>
        )}
        <Field label="Stop loss" htmlFor="backtest-sl">
          <NumberInput
            id="backtest-sl"
            value={form.sl}
            step={step}
            invalid={sl === 0}
            onChange={e => onChange({ ...form, sl: e.target.value })}
          />
          <span className={styles.note}>{sl > 0 ? `${pips(sl)} · drag the red line on the chart` : 'Required'}</span>
        </Field>
        <Field label="Take profit (optional)" htmlFor="backtest-tp">
          <NumberInput
            id="backtest-tp"
            value={form.tp}
            step={step}
            onChange={e => onChange({ ...form, tp: e.target.value })}
          />
          <span className={styles.note}>{tp !== null ? `${pips(tp)}${rOf(tp)}` : 'No take profit'}</span>
        </Field>
        {error && <Hint tone="error">{error}</Hint>}
        {form.mode === 'edit' && (
          <Button variant="danger" onClick={onClosePosition}>Close at the current price</Button>
        )}
        <button type="submit" hidden />
      </form>
    </SidePanel>
  );
}
