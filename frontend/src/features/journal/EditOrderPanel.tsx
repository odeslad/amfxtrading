import { useState } from 'react';
import { type Position, type TpRatio, fmt, fmtDistance, isBuySide, orderDistancePips, pricePrecision, tpForRatio, TP_RATIOS, TYPE_LABEL } from './utils/position';
import { errorMessage } from '../../lib/api';
import { modifyCommand, sendCommands, type Command } from '../../lib/commands';
import { addToast } from '../../lib/toast';
import { Button } from '../../shared/ui';
import { OrderList } from './OrderList';
import { GroupInfo } from './GroupInfo';
import { trackBatch } from '../../lib/commandBatch';
import styles from './BulkEditPanel.module.css';
import own from './EditOrderPanel.module.css';
import dockedStyles from '../../shared/ui/DockedPanel.module.css';

interface EditOrderPanelProps {
  open: boolean;
  orders: Position[];   // one order, or a group sharing symbol and type
  onClose: () => void;
  // Laid out next to the chart (no backdrop) instead of over it.
  docked?: boolean;
}

const parse = (v: string): number | null => (v.trim() === '' ? null : Number(v));

// The price a pending order fills at: ask for buys, bid for sells.
const fillQuote = (p: Position): number | null => (isBuySide(p.type) ? p.currentAsk : p.currentBid) ?? null;

// A limit waits behind the market and a stop ahead of it; a price on the wrong
// side is rejected by the EA, so the panel refuses it first.
function wrongSide(p: Position, price: number): string | null {
  const quote = fillQuote(p);
  if (quote === null) return null;
  const label = TYPE_LABEL[p.type].toLowerCase();
  const side = isBuySide(p.type) ? 'ask' : 'bid';
  switch (p.type) {
    case 2: return price < quote ? null : `A ${label} must sit below the ${side} (${fmt(quote, 5)})`;
    case 3: return price > quote ? null : `A ${label} must sit above the ${side} (${fmt(quote, 5)})`;
    case 4: return price > quote ? null : `A ${label} must sit above the ${side} (${fmt(quote, 5)})`;
    case 5: return price < quote ? null : `A ${label} must sit below the ${side} (${fmt(quote, 5)})`;
    default: return null;
  }
}

export function EditOrderPanel({ open, orders, onClose, docked = false }: EditOrderPanelProps) {
  const [price, setPrice] = useState('');
  const [sl, setSl] = useState('');
  const [tp, setTp] = useState('');
  const [ratio, setRatio] = useState<TpRatio | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Reset the form during render when the panel closes.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) { setPrice(''); setSl(''); setTp(''); setRatio(null); setSubmitting(false); }
  }

  const first = orders[0];
  const many = orders.length > 1;
  const newPrice = parse(price);
  const priceValid = newPrice === null || (Number.isFinite(newPrice) && newPrice > 0);
  const sideError = first && newPrice !== null && priceValid ? wrongSide(first, newPrice) : null;
  const quote = first ? fillQuote(first) : null;
  const newDistance = first && newPrice !== null && priceValid ? orderDistancePips({ ...first, openPrice: newPrice }) : null;
  const precision = first ? pricePrecision(first.symbol) : 5;

  // The typed price and SL win over each order's own; no SL at all keeps the TP.
  const stopFor = (p: Position): number => (sl ? parseFloat(sl) : p.sl);
  const ratioTpFor = (p: Position): number | null => {
    const stop = stopFor(p);
    return ratio !== null && stop ? tpForRatio(newPrice ?? p.openPrice, stop, isBuySide(p.type), ratio, precision) : null;
  };
  const tpFor = (p: Position): number => ratio !== null ? ratioTpFor(p) ?? p.tp : (tp ? parseFloat(tp) : p.tp);
  const ratioTps = orders.map(ratioTpFor);
  const sharedRatioTp = ratioTps.length > 0 && ratioTps.every(v => v !== null && v === ratioTps[0]) ? ratioTps[0] : null;
  const chooseRatio = (r: TpRatio): void => { setRatio(r); setTp(''); };

  const canSubmit = !submitting && (price || sl || tp || ratio !== null) && priceValid && !sideError;

  const send = async (label: string, commands: Command[]): Promise<void> => {
    setSubmitting(true);
    try {
      trackBatch(label, commands);
      await sendCommands(commands);
      addToast(`Modify sent for ${orders.length} order${many ? 's' : ''}`, 'info');
      onClose();
    } catch (err) {
      addToast(errorMessage(err, 'Failed to send modify commands'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const removeSl = () => send('SL removed', orders.map(p => modifyCommand(p, 0, p.tp)));
  const removeTp = () => send('TP removed', orders.map(p => modifyCommand(p, p.sl, 0)));
  const handleSubmit = () => {
    if (!canSubmit) return;
    void send('Order updated', orders.map(p => modifyCommand(p, stopFor(p), tpFor(p), newPrice ?? undefined)));
  };

  return (
    <>
      {open && !docked && <div className={styles.backdrop} onClick={onClose} />}
      <div className={docked ? `${styles.panel} ${dockedStyles.docked} ${open ? '' : dockedStyles.hidden}` : `${styles.panel} ${open ? styles.panelOpen : ''}`}>
        <div className={styles.header}>
          <div className={styles.title}>{many ? `Edit ${orders.length} orders` : `Edit order · ${first?.ticket ?? ''}`}</div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className={styles.form}>
          <OrderList orders={orders} />
          <GroupInfo entries={orders} onTakenOut={onClose} />
          <p className={styles.hint}>Leave a field empty to keep {many ? "each order's" : 'the'} current value.</p>

          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label}>Price</label>
              <input
                type="number"
                className={styles.input}
                value={price}
                onChange={e => setPrice(e.target.value)}
                placeholder={many ? 'keep' : first ? fmt(first.openPrice, 5) : ''}
                step="0.00001"
                inputMode="decimal"
              />
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label}>SL</label>
              <input
                type="number"
                className={styles.input}
                value={sl}
                onChange={e => setSl(e.target.value)}
                placeholder={many ? 'keep' : first ? fmt(first.sl, 5) : '0'}
                step="0.00001"
                inputMode="decimal"
              />
            </div>
            <div className={styles.field}>
              <div className={styles.tpLabelRow}>
                <label className={styles.label}>TP</label>
                <div className={styles.ratioBtns}>
                  {TP_RATIOS.map(r => (
                    <button
                      key={r}
                      type="button"
                      className={`${styles.ratioBtn} ${ratio === r ? styles.ratioBtnActive : ''}`}
                      onClick={() => chooseRatio(r)}
                    >
                      {r}:1
                    </button>
                  ))}
                </div>
              </div>
              {ratio === null ? (
                <input
                  type="number"
                  className={styles.input}
                  value={tp}
                  onChange={e => setTp(e.target.value)}
                  placeholder={many ? 'keep' : first ? fmt(first.tp, 5) : '0.00000'}
                  step="0.00001"
                  inputMode="decimal"
                />
              ) : (
                <div className={styles.ratioChip}>
                  <span>
                    <span className={styles.ratioChipRatio}>{ratio}:1</span>
                    {sharedRatioTp !== null && ` · ${sharedRatioTp.toFixed(precision)}`}
                  </span>
                  <button type="button" className={styles.ratioChipClear} onClick={() => setRatio(null)} aria-label="Back to price">✕</button>
                </div>
              )}
            </div>
          </div>

          {ratio !== null && (
            <div className={styles.ratioPreview}>
              {orders.map((p, i) => {
                const value = ratioTps[i];
                return (
                  <div key={`${p.broker}-${p.ticket}`} className={styles.ratioPreviewRow}>
                    <span>#{p.ticket} · {value !== null ? `price ${(newPrice ?? p.openPrice).toFixed(precision)}` : 'no SL'}</span>
                    <span className={value !== null ? styles.ratioPreviewValue : styles.ratioPreviewKept}>
                      {value !== null ? `TP ${value.toFixed(precision)}` : 'TP kept'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {orders.some(p => p.sl || p.tp) && (
            <div className={styles.removeRow}>
              <Button size="sm" onClick={removeSl} disabled={submitting || !orders.some(p => p.sl)}>Remove SL</Button>
              <Button size="sm" onClick={removeTp} disabled={submitting || !orders.some(p => p.tp)}>Remove TP</Button>
            </div>
          )}

          <div className={own.stats}>
            <div className={own.stat}>
              <span className={styles.label}>Current price · {first && isBuySide(first.type) ? 'ask' : 'bid'}</span>
              <span className={own.statValue}>{quote !== null ? fmt(quote, 5) : '—'}</span>
            </div>
            <div className={`${own.stat} ${own.statRight}`}>
              <span className={styles.label}>New distance</span>
              <span className={`${own.statValue} ${own.statBig} ${newDistance === null ? own.muted : newDistance >= 0 ? own.profit : own.loss}`}>{fmtDistance(newDistance)}</span>
            </div>
          </div>

          {sideError && <div className={own.error}>{sideError}</div>}

          <button type="button" className={styles.submitBtn} onClick={handleSubmit} disabled={!canSubmit}>
            {submitting ? 'Sending...' : many ? `Save · ${orders.length} orders` : 'Modify order'}
          </button>
        </div>
      </div>
    </>
  );
}
