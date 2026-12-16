import { Button, SaveStatus, SidePanel, StatStrip, StatTile, type SaveStatusState } from '../../shared/ui';
import { pricePrecision } from '../journal/utils/position';
import { currentR, totalR, type BacktestPosition, type ClosedTrade } from './backtestPositions';
import { fmtR, instantText, sideLabel } from './positionForm';
import styles from './BacktestNotebook.module.css';

export interface NotebookSession {
  // The name of the saved session; null while the session is not saved.
  name: string | null;
  status: SaveStatusState;
  error: string | null;
  onSave: () => void;
  onRetry: () => void;
  onNew: () => void;
  onSessions: () => void;
}

interface BacktestNotebookProps {
  open: boolean;
  positions: BacktestPosition[];
  pending: BacktestPosition[];
  closed: ClosedTrade[];
  bid: number | null;
  width: number;
  onWidthChange: (width: number) => void;
  onEdit: (id: number) => void;
  // Closes a position at the current price, or cancels a pending order.
  onClosePosition: (id: number) => void;
  onReset: () => void;
  onClose: () => void;
  session: NotebookSession;
}

const REASON_LABEL: Record<ClosedTrade['reason'], string> = { sl: 'SL', tp: 'TP', manual: 'Manual' };

const price = (value: number, symbol: string): string => value.toFixed(pricePrecision(symbol));
const sideClass = (side: BacktestPosition['side']): string => (side === 'buy' ? styles.gain : styles.loss);
const rClass = (r: number): string => (r >= 0 ? styles.gain : styles.loss);

export function BacktestNotebook({ open, positions, pending, closed, bid, width, onWidthChange, onEdit, onClosePosition, onReset, onClose, session }: BacktestNotebookProps) {
  const total = totalR(closed);
  const newestFirst = [...closed].reverse();

  return (
    <SidePanel
      docked
      open={open}
      title="Notebook"
      onClose={onClose}
      dockedWidth={width}
      onDockedWidthChange={onWidthChange}
      footer={
        <Button variant="danger" className={styles.reset} onClick={onReset} disabled={closed.length === 0 && positions.length === 0 && pending.length === 0}>
          Reset notebook
        </Button>
      }
    >
      <div className={styles.notebook}>
        <section className={styles.session} aria-label="Session">
          <div className={styles.sessionRow}>
            <div className={styles.sessionName}>
              <span className={styles.heading}>Session</span>
              <span className={session.name === null ? styles.unsaved : styles.name} title={session.name ?? undefined}>{session.name ?? 'Not saved'}</span>
            </div>
            <div className={styles.sessionActions}>
              {session.name === null
                ? <Button size="sm" variant="primary" onClick={session.onSave}>Save</Button>
                : <Button size="sm" variant="outlined" onClick={session.onNew}>New</Button>}
              <Button size="sm" variant="outlined" onClick={session.onSessions}>Sessions</Button>
            </div>
          </div>
          {session.name !== null && <SaveStatus state={session.status} error={session.error} onRetry={session.onRetry} />}
        </section>
        <StatStrip>
          <StatTile label="Trades" value={closed.length} big />
          <StatTile label="Total" value={fmtR(total)} tone={closed.length === 0 ? 'neutral' : total >= 0 ? 'green' : 'red'} big />
        </StatStrip>
        {positions.length > 0 && (
          <section className={styles.block}>
            <h3 className={styles.heading}>Open · {positions.length}</h3>
            {positions.map(p => (
              <div key={p.id} className={styles.card}>
                <div className={styles.line}>
                  <span><span className={sideClass(p.side)}>{p.side.toUpperCase()}</span> {p.symbol} @ {price(p.entry, p.symbol)}</span>
                  {bid !== null && <span className={rClass(currentR(p, bid))}>{fmtR(currentR(p, bid))}</span>}
                </div>
                <div className={`${styles.line} ${styles.sub}`}>
                  <span>SL {price(p.sl, p.symbol)}</span>
                  <span>{p.tp === null ? 'No TP' : `TP ${price(p.tp, p.symbol)}`}</span>
                </div>
                <div className={styles.actions}>
                  <Button size="sm" variant="outlined" onClick={() => onEdit(p.id)}>Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => onClosePosition(p.id)} disabled={bid === null}>Close</Button>
                </div>
              </div>
            ))}
          </section>
        )}
        {pending.length > 0 && (
          <section className={styles.block}>
            <h3 className={styles.heading}>Pending · {pending.length}</h3>
            {pending.map(p => (
              <div key={p.id} className={styles.card}>
                <div className={styles.line}>
                  <span><span className={sideClass(p.side)}>{sideLabel(p).toUpperCase()}</span> {p.symbol} @ {price(p.entry, p.symbol)}</span>
                </div>
                <div className={`${styles.line} ${styles.sub}`}>
                  <span>SL {price(p.sl, p.symbol)}</span>
                  <span>{p.tp === null ? 'No TP' : `TP ${price(p.tp, p.symbol)}`}</span>
                </div>
                <div className={styles.actions}>
                  <Button size="sm" variant="outlined" onClick={() => onEdit(p.id)}>Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => onClosePosition(p.id)}>Cancel</Button>
                </div>
              </div>
            ))}
          </section>
        )}
        <section className={styles.block}>
          <h3 className={styles.heading}>Closed · {closed.length}</h3>
          {newestFirst.length === 0 ? (
            <p className={styles.empty}>No closed trades yet.</p>
          ) : (
            <div className={styles.trades} role="table" aria-label="Closed trades">
              <div className={styles.tradesHead} role="row">
                <span role="columnheader">Opened</span>
                <span role="columnheader">Side</span>
                <span role="columnheader">Exit</span>
                <span role="columnheader" className={styles.right}>R</span>
              </div>
              {newestFirst.map(t => (
                <div key={t.id} className={styles.trade} role="row">
                  <span role="cell">{t.symbol}<span className={styles.sub}>{instantText(t.openInstant)}</span></span>
                  <span role="cell"><span className={sideClass(t.side)}>{t.side.toUpperCase()}</span><span className={styles.sub}>{price(t.entry, t.symbol)}</span></span>
                  <span role="cell">{price(t.exit, t.symbol)}<span className={styles.sub}>{REASON_LABEL[t.reason]}</span></span>
                  <span role="cell" className={`${styles.right} ${rClass(t.r)}`}>{fmtR(t.r)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </SidePanel>
  );
}
