import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiFetch, apiSend, errorMessage } from '../../lib/api';
import { Badge, Button, ConfirmDialog, EmptyState, Hint, IconButton, Loading, SidePanel } from '../../shared/ui';
import { IconCross, IconEdit } from '../../shared/ui/icons';
import { BacktestSaveDialog } from './BacktestSaveDialog';
import { fmtR, instantText } from './positionForm';
import styles from './BacktestSessionsPanel.module.css';

export interface SessionSummary {
  id: number;
  name: string;
  broker: string;
  symbol: string;
  instant: number;
  closedCount: number;
  totalR: number;
  updatedAt: string;
}

interface BacktestSessionsPanelProps {
  width: number;
  onWidthChange: (width: number) => void;
  // The saved session being worked on, marked in the list.
  openId: number | null;
  // The brokers the user can see: a session of another one cannot be opened.
  brokers: string[];
  // Why the session asked for could not be opened.
  openError: { id: number; message: string } | null;
  onOpen: (session: SessionSummary) => void;
  onRenamed: (id: number, name: string) => void;
  onDeleted: (id: number) => void;
  onNew: () => void;
  onBack: () => void;
  onClose: () => void;
}

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const savedAgo = (iso: string, now: number): string => {
  const then = Date.parse(iso);
  const age = now - then;
  if (!Number.isFinite(then)) return '';
  if (age < MINUTE_MS) return 'saved just now';
  if (age < HOUR_MS) return `saved ${Math.floor(age / MINUTE_MS)} min ago`;
  if (age < DAY_MS) return `saved ${Math.floor(age / HOUR_MS)} h ago`;
  const d = new Date(then);
  return `saved ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

// The saved sessions of the user: open one, rename it, delete it.
export function BacktestSessionsPanel({
  width, onWidthChange, openId, brokers, openError, onOpen, onRenamed, onDeleted, onNew, onBack, onClose,
}: BacktestSessionsPanelProps) {
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [renaming, setRenaming] = useState<SessionSummary | null>(null);
  const [deleting, setDeleting] = useState<SessionSummary | null>(null);
  const [working, setWorking] = useState(false);

  const load = useCallback((signal?: AbortSignal) => {
    apiFetch<SessionSummary[]>('/backtest-sessions', { signal })
      .then(list => { setSessions(list); setError(null); setNow(Date.now()); })
      .catch(err => { if (!signal?.aborted) setError(errorMessage(err, 'The sessions could not be loaded.')); });
  }, []);
  useEffect(() => {
    const ac = new AbortController();
    load(ac.signal);
    return () => ac.abort();
  }, [load, openId]);

  const rename = async (name: string): Promise<string | null> => {
    if (!renaming) return null;
    try {
      await apiSend(`/backtest-sessions/${renaming.id}`, 'PATCH', { name });
      onRenamed(renaming.id, name);
      load();
      return null;
    } catch (err) {
      return err instanceof ApiError && err.status === 409 ? 'You already have a session with that name.' : errorMessage(err, 'The session could not be renamed.');
    }
  };

  const confirmDelete = () => {
    if (!deleting) return;
    setWorking(true);
    apiSend(`/backtest-sessions/${deleting.id}`, 'DELETE')
      .then(() => { onDeleted(deleting.id); load(); })
      .catch(err => setError(errorMessage(err, 'The session could not be deleted.')))
      .finally(() => { setWorking(false); setDeleting(null); });
  };

  return (
    <>
      <SidePanel
        docked
        open
        title={sessions && sessions.length > 0 ? `Sessions · ${sessions.length}` : 'Sessions'}
        onClose={onClose}
        dockedWidth={width}
        onDockedWidthChange={onWidthChange}
        headerAside={<Button size="sm" variant="outlined" onClick={onBack}>‹ Notebook</Button>}
        footer={<Button variant="outlined" className={styles.wide} onClick={onNew}>New session</Button>}
      >
        {error && <Hint tone="error">{error}</Hint>}
        {sessions === null && !error && <Loading label="Loading the sessions" />}
        {sessions !== null && sessions.length === 0 && (
          <EmptyState>
            <span className={styles.emptyTitle}>No saved sessions</span>
            <span>Open the notebook and press Save to keep the session you are working on. From then on it saves itself.</span>
          </EmptyState>
        )}
        {sessions !== null && sessions.length > 0 && (
          <ul className={styles.list}>
            {sessions.map(s => {
              const isOpen = s.id === openId;
              const blocked = brokers.includes(s.broker) ? null : `${s.broker} is not available: this session cannot be opened.`;
              const failed = openError?.id === s.id ? openError.message : null;
              return (
                <li key={s.id} className={isOpen ? styles.rowOpen : styles.row}>
                  <div className={styles.top}>
                    <button
                      type="button"
                      className={styles.name}
                      title={s.name}
                      disabled={blocked !== null || isOpen}
                      onClick={() => onOpen(s)}
                    >
                      {s.name}
                    </button>
                    {isOpen && <Badge tone="orange">Open</Badge>}
                    <IconButton variant="bare" icon={<IconEdit />} label={`Rename ${s.name}`} onClick={() => setRenaming(s)} />
                    <IconButton variant="bare" icon={<IconCross />} label={`Delete ${s.name}`} onClick={() => setDeleting(s)} />
                  </div>
                  <span className={styles.where}>{s.broker} · {s.symbol} · {instantText(s.instant)}</span>
                  <div className={styles.result}>
                    <span>
                      {s.closedCount} {s.closedCount === 1 ? 'trade' : 'trades'} · <span className={s.closedCount === 0 ? styles.flat : s.totalR >= 0 ? styles.gain : styles.loss}>{fmtR(s.totalR)}</span>
                    </span>
                    <span className={styles.flat}>{savedAgo(s.updatedAt, now)}</span>
                  </div>
                  {(blocked ?? failed) && <Hint tone={blocked ? 'warning' : 'error'}>{blocked ?? failed}</Hint>}
                </li>
              );
            })}
          </ul>
        )}
      </SidePanel>
      {renaming && (
        <BacktestSaveDialog
          title="Rename the session"
          note="Only the name changes."
          confirmLabel="Rename"
          initialName={renaming.name}
          onSubmit={rename}
          onClose={() => setRenaming(null)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        title="Delete the session?"
        description={deleting ? `"${deleting.name}" is deleted with its ${deleting.closedCount} closed ${deleting.closedCount === 1 ? 'trade' : 'trades'}, its open positions and its drawings. This cannot be undone.` : ''}
        confirmLabel="Delete"
        confirming={working}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
