import { useEffect, useState } from 'react';
import { Button, Checkbox, Field, Hint, IsoDateInput, Loading, Segmented, SidePanel, TextInput, dayKey } from '../../shared/ui';
import { errorMessage } from '../../lib/api';
import { fetchNotebookTrades, type NotebookTrade } from '../../lib/useNotebook';
import { addDays, parseDayKey } from './notebookDates';
import { TradeSummary } from './LinkedTrades';
import styles from './LinkTradesPanel.module.css';

type Scope = 'day' | 'other';

interface LinkTradesPanelProps {
  open: boolean;
  day: string;
  linked: NotebookTrade[];
  onSave: (trades: NotebookTrade[]) => void;
  onClose: () => void;
}

const SCOPE_OPTIONS: { value: Scope; label: string }[] = [
  { value: 'day', label: 'This day' },
  { value: 'other', label: 'Other dates' },
];

const TICKETS_MAX = 50;
const TRADES_LIMIT = 200;

const weekBefore = (day: string): string => {
  const date = parseDayKey(day);
  return date ? dayKey(addDays(date, -7)) : day;
};

export function LinkTradesPanel({ open, day, linked, onSave, onClose }: LinkTradesPanelProps) {
  const [scope, setScope] = useState<Scope>('day');
  const [from, setFrom] = useState(() => weekBefore(day));
  const [to, setTo] = useState(day);
  const [filter, setFilter] = useState('');
  const [trades, setTrades] = useState<NotebookTrade[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Map<number, NotebookTrade>>(() => new Map(linked.map((trade) => [trade.ticket, trade])));

  useEffect(() => {
    if (!open) return;
    const ac = new AbortController();
    const query = scope === 'day' ? { day } : { from, to };
    fetchNotebookTrades(query, ac.signal)
      .then((rows) => { setTrades(rows); setError(null); })
      .catch((err: unknown) => {
        if (ac.signal.aborted) return;
        setTrades([]);
        setError(errorMessage(err));
      });
    return () => ac.abort();
  }, [open, scope, day, from, to]);

  function handleToggle(trade: NotebookTrade) {
    setSelected((current) => {
      const next = new Map(current);
      if (next.has(trade.ticket)) next.delete(trade.ticket);
      else next.set(trade.ticket, trade);
      return next;
    });
  }

  function handleScope(next: Scope) {
    setTrades(null);
    setScope(next);
  }

  const needle = filter.trim().toLowerCase();
  const visible = (trades ?? []).filter((trade) => !needle || trade.broker.toLowerCase().includes(needle) || trade.symbol.toLowerCase().includes(needle));
  const tooMany = selected.size > TICKETS_MAX;

  return (
    <SidePanel
      open={open}
      title="Link trades"
      width="wide"
      onClose={onClose}
      footer={(
        <div className={styles.footer}>
          <Button variant="outlined" onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={tooMany} onClick={() => onSave([...selected.values()])}>Save · {selected.size} linked</Button>
        </div>
      )}
    >
      <div className={styles.controls}>
        <Segmented label="Trades from" options={SCOPE_OPTIONS} value={scope} onChange={handleScope} />
        {scope === 'other' && (
          <div className={styles.dates}>
            <Field label="From" htmlFor="notebook-link-from">
              <IsoDateInput id="notebook-link-from" value={from} onChange={(value) => { setTrades(null); setFrom(value); }} />
            </Field>
            <Field label="To" htmlFor="notebook-link-to">
              <IsoDateInput id="notebook-link-to" value={to} onChange={(value) => { setTrades(null); setTo(value); }} />
            </Field>
          </div>
        )}
        <div className={styles.filterRow}>
          <TextInput aria-label="Filter by broker or symbol" placeholder="Broker or symbol" value={filter} onChange={(event) => setFilter(event.target.value)} />
          <span className={styles.count}>{visible.length} trades</span>
        </div>
        {trades !== null && trades.length >= TRADES_LIMIT && (
          <Hint tone="warning">Showing the first {TRADES_LIMIT} trades{scope === 'other' ? '. Narrow the dates to see the rest' : ' of this day'}.</Hint>
        )}
        {tooMany && <Hint tone="warning">A note links at most {TICKETS_MAX} trades.</Hint>}
        {error && <Hint tone="error">{error}</Hint>}
      </div>

      {trades === null ? <Loading /> : visible.length === 0 ? (
        <Hint>No closed trades {scope === 'day' ? 'on this day' : 'in these dates'}.</Hint>
      ) : (
        <div className={styles.list}>
          {visible.map((trade) => (
            <label key={trade.ticket} className={`${styles.item} ${selected.has(trade.ticket) ? styles.itemSelected : ''}`}>
              <Checkbox checked={selected.has(trade.ticket)} onChange={() => handleToggle(trade)} />
              <TradeSummary trade={trade} />
            </label>
          ))}
        </div>
      )}
    </SidePanel>
  );
}
