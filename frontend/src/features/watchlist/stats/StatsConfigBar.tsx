import { useState } from 'react';
import { Button, ConfirmDialog, Select, TextInput } from '../../../shared/ui';
import type { StatsConfig } from './useStatsConfigs';
import styles from './WatchlistStats.module.css';

interface StatsConfigBarProps {
  configs: StatsConfig[];
  selectedId: number | null;
  current: Omit<StatsConfig, 'id' | 'name'>;
  onPick: (config: StatsConfig | null) => void;
  onSave: (next: StatsConfig[], pickName: string | null) => Promise<void>;
}

type NameMode = { kind: 'saveAs' } | { kind: 'rename'; id: number };

const UNSAVED = '';

export function StatsConfigBar({ configs, selectedId, current, onPick, onSave }: StatsConfigBarProps) {
  const [mode, setMode] = useState<NameMode | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const selected = configs.find(c => c.id === selectedId) ?? null;

  const startName = (next: NameMode, initial: string) => {
    setMode(next);
    setName(initial);
    setError(null);
  };

  const submitName = async () => {
    const trimmed = name.trim();
    if (!trimmed || !mode) return;
    const taken = configs.some(c => c.name.toLowerCase() === trimmed.toLowerCase() && (mode.kind === 'saveAs' || c.id !== mode.id));
    if (taken) {
      setError('Name already used');
      return;
    }
    const next = mode.kind === 'saveAs'
      ? [...configs, { ...current, name: trimmed }]
      : configs.map(c => (c.id === mode.id ? { ...c, name: trimmed } : c));
    try {
      await onSave(next, trimmed);
      setMode(null);
    } catch {
      setError('Could not save');
    }
  };

  const remove = async () => {
    setConfirmDelete(false);
    if (!selected) return;
    await onSave(configs.filter(c => c.id !== selected.id), null).catch(() => setError('Could not delete'));
  };

  if (mode) {
    return (
      <div className={styles.configBar}>
        <span className={styles.label}>{mode.kind === 'saveAs' ? 'Save as' : 'Rename'}</span>
        <TextInput
          size="sm"
          value={name}
          maxLength={40}
          autoFocus
          aria-label="Config name"
          onChange={e => setName(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') void submitName(); if (e.key === 'Escape') setMode(null); }}
        />
        <Button size="sm" variant="primary" disabled={!name.trim()} onClick={() => void submitName()}>Save</Button>
        <Button size="sm" variant="ghost" onClick={() => setMode(null)}>Cancel</Button>
        {error && <span className={styles.error}>{error}</span>}
      </div>
    );
  }

  return (
    <div className={styles.configBar}>
      <label className={styles.field}>
        <span className={styles.label}>Config</span>
        <Select
          size="sm"
          value={selected?.id === undefined ? UNSAVED : String(selected.id)}
          onChange={e => onPick(configs.find(c => String(c.id) === e.target.value) ?? null)}
        >
          <option value={UNSAVED}>— Unsaved —</option>
          {configs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </label>
      <Button size="sm" variant="outlined" onClick={() => startName({ kind: 'saveAs' }, '')}>Save as…</Button>
      {selected?.id !== undefined && (
        <>
          <Button size="sm" variant="outlined" onClick={() => startName({ kind: 'rename', id: selected.id as number }, selected.name)}>Rename</Button>
          <Button size="sm" variant="danger" onClick={() => setConfirmDelete(true)}>Delete</Button>
        </>
      )}
      {error && <span className={styles.error}>{error}</span>}
      <ConfirmDialog
        open={confirmDelete}
        title="Delete config"
        description={`Delete "${selected?.name ?? ''}"?`}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => void remove()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
