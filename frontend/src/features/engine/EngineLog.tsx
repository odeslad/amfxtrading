import { useState } from 'react';
import { Badge, Button, EmptyState, Loading, Section, Select, Table, type TableColumn } from '../../shared/ui';
import { useVisibility } from '../../lib/visibility';
import { actionTone, ALL_ACCOUNTS, madridTime, type EngineEvent } from './engineEvents';
import { useEngineEvents } from './useEngineEvents';
import styles from './EngineLog.module.css';

const pairClass = (event: EngineEvent): string | undefined =>
  event.direction === 'buy' ? styles.buy : event.direction === 'sell' ? styles.sell : undefined;

const COLUMNS: TableColumn<EngineEvent>[] = [
  { key: 'at', label: 'Time', mono: true, render: e => <span className={styles.muted}>{madridTime(e.at)}</span> },
  { key: 'broker', label: 'Account', mono: true, render: e => (e.broker ?? '—').toUpperCase() },
  { key: 'symbol', label: 'Pair', mono: true, render: e => <span className={pairClass(e)}>{e.symbol ?? '—'}</span> },
  { key: 'action', label: 'Action', render: e => <Badge tone={actionTone(e.action)}>{e.action}</Badge> },
  { key: 'detail', label: 'Detail', wrap: true, width: '100%', render: e => <span className={styles.muted}>{e.detail}</span> },
];

function EventCard({ event }: { event: EngineEvent }) {
  return (
    <div className={styles.card}>
      <div className={styles.cardTop}>
        <span className={styles.mono}>
          <span className={pairClass(event)}>{event.symbol ?? '—'}</span> <span className={styles.muted}>{(event.broker ?? '').toUpperCase()}</span>
        </span>
        <Badge tone={actionTone(event.action)}>{event.action}</Badge>
      </div>
      <span className={styles.muted}>{event.detail}</span>
      <span className={`${styles.mono} ${styles.muted}`}>{madridTime(event.at)}</span>
    </div>
  );
}

// Spec 079: what the engine did and why, newest first, live.
export function EngineLog() {
  const [account, setAccount] = useState(ALL_ACCOUNTS);
  const visibility = useVisibility();
  const accounts = Object.keys(visibility.activeSymbols).sort((a, b) => a.localeCompare(b));
  const { events, loading, hasOlder, loadOlder } = useEngineEvents(account);

  const filter = (
    <label className={styles.filter}>
      Account
      <Select size="sm" value={account} onChange={e => setAccount(e.target.value)} aria-label="Account">
        <option value={ALL_ACCOUNTS}>All</option>
        {accounts.map(a => <option key={a} value={a}>{a.toUpperCase()}</option>)}
      </Select>
    </label>
  );

  return (
    <Section title="Log" description="What the engine did and why, newest first. Kept 30 days." actions={filter}>
      {loading ? (
        <Loading />
      ) : (
        <Table
          columns={COLUMNS}
          rows={events}
          rowKey={e => String(e.id)}
          renderCard={e => <EventCard event={e} />}
          empty={<EmptyState>No engine actions yet. Each order, cancel, close and skipped signal shows here as it happens.</EmptyState>}
        />
      )}
      {!loading && hasOlder && (
        <div className={styles.more}>
          <Button variant="outlined" size="sm" onClick={loadOlder}>Load older</Button>
        </div>
      )}
    </Section>
  );
}
