import { Button, Field, Hint, NumberInput, Segmented, SidePanel, type SegmentOption } from '../../shared/ui';
import { pipSize, pricePrecision } from '../journal/utils/position';
import {
  currentR, entryPrice, modifyError, openError, orderError, orderKind, rAt, type BacktestPosition, type Side,
} from './backtestPositions';
import { fmtR, parseSl, parseTp, sideLabel, type PositionFormState } from './positionForm';
import styles from './BacktestPositionForm.module.css';

interface BacktestPositionFormProps {
  form: PositionFormState | null;
  symbol: string;
  bid: number | null;
  spread: number;
  // The position or the pending order being edited.
  position: BacktestPosition | null;
  onChange: (form: PositionFormState) => void;
  onSideChange: (side: Side) => void;
  onSubmit: () => void;
  onCancel: () => void;
  // Closes the position at the current price, or cancels the pending order.
  onRemove: () => void;
}

const SIDE_OPTIONS: SegmentOption<Side>[] = [
  { value: 'buy', label: 'Buy', tone: 'buy' },
  { value: 'sell', label: 'Sell', tone: 'sell' },
];

export function BacktestPositionForm({
  form, symbol, bid, spread, position, onChange, onSideChange, onSubmit, onCancel, onRemove,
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
  const usedSpread = position?.spread ?? spread;
  const waiting = form.entry !== null;
  const orderEntry = waiting ? parseSl(form.entry ?? '') : 0;
  const entry = waiting ? orderEntry : form.mode === 'new' ? entryPrice(side, bid, spread) : position!.entry;
  const kind = waiting && orderEntry > 0 ? orderKind(side, orderEntry, bid, usedSpread) : undefined;
  const error = waiting
    ? orderError(side, orderEntry, bid, usedSpread, sl, tp)
    : form.mode === 'new' ? openError(side, bid, spread, sl, tp) : modifyError(position!, bid, sl, tp);

  // An order is measured against the SL it will execute with; an open position against its first one.
  const initialSl = waiting || form.mode === 'new' ? sl : position!.initialSl;
  const measured: BacktestPosition = { id: 0, broker: '', symbol, openInstant: 0, spread: usedSpread, side, entry, initialSl, sl, tp };
  const pips = (price: number): string => `${(Math.abs(price - entry) / pip).toFixed(1)} pips`;
  const rOf = (price: number): string => (entry === initialSl || entry === 0 ? '' : ` · ${fmtR(rAt(measured, price))}`);

  const name = sideLabel({ side, kind });
  const market = entryPrice(side, bid, usedSpread);
  const entryNote = orderEntry > 0
    ? `${name} · ${(Math.abs(orderEntry - market) / pip).toFixed(1)} pips ${orderEntry < market ? 'below' : 'above'} the price · drag the yellow line`
    : 'Required';
  const title = form.mode === 'new'
    ? `${waiting ? 'New order' : 'New position'} · ${symbol}`
    : `${name} #${form.id} · ${symbol}`;
  const submitLabel = form.mode === 'edit' ? 'Save' : waiting ? `Place ${name.toLowerCase()}` : `Open ${side}`;

  return (
    <SidePanel
      docked
      open
      title={title}
      onClose={onCancel}
      footer={
        <div className={styles.footer}>
          <Button variant="outlined" onClick={onCancel}>Cancel</Button>
          <Button variant={form.mode === 'edit' ? 'primary' : side} onClick={onSubmit} disabled={error !== null}>{submitLabel}</Button>
        </div>
      }
    >
      <form className={styles.form} onSubmit={e => { e.preventDefault(); if (error === null) onSubmit(); }}>
        {form.mode === 'new' && (
          <Segmented options={SIDE_OPTIONS} value={side} onChange={onSideChange} label="Side" stretch />
        )}
        {waiting ? (
          <Field label="Entry price" htmlFor="backtest-entry">
            <NumberInput
              id="backtest-entry"
              value={form.entry ?? ''}
              step={step}
              invalid={orderEntry === 0}
              onChange={e => onChange({ ...form, entry: e.target.value })}
            />
            <span className={styles.note}>{entryNote}</span>
          </Field>
        ) : (
          <div className={styles.readout}>
            <span className={styles.readoutLabel}>
              {form.mode === 'new' ? `Entry (price${side === 'buy' ? ` + ${(spread / pip).toFixed(1)} pips` : ''})` : 'Entry'}
            </span>
            <span className={styles.readoutValue}>{entry.toFixed(precision)}</span>
          </div>
        )}
        {form.mode === 'edit' && !waiting && (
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
          <Button variant="danger" onClick={onRemove}>{waiting ? 'Cancel the order' : 'Close at the current price'}</Button>
        )}
        <button type="submit" hidden />
      </form>
    </SidePanel>
  );
}
