import { useState, type FormEvent } from 'react';
import { Button, Field, Hint, SidePanel, TextInput } from '../../shared/ui';
import styles from './BacktestSaveDialog.module.css';

interface BacktestSaveDialogProps {
  title: string;
  note: string;
  confirmLabel: string;
  initialName: string;
  // Answers why the name was not taken, or null when it was.
  onSubmit: (name: string) => Promise<string | null>;
  onClose: () => void;
}

const NAME_MAX = 60;

// The name of a session, to save it and to rename it. Mounted only while it is asked.
export function BacktestSaveDialog({ title, note, confirmLabel, initialName, onSubmit, onClose }: BacktestSaveDialogProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const trimmed = name.trim();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (trimmed === '' || working) return;
    setWorking(true);
    const reason = await onSubmit(trimmed);
    setWorking(false);
    if (reason === null) onClose();
    else setError(reason);
  };

  return (
    <SidePanel open title={title} onClose={onClose}>
      <form className={styles.form} onSubmit={e => { void submit(e); }}>
        <Field label="Name" htmlFor="backtest-session-name">
          <TextInput
            id="backtest-session-name"
            autoFocus
            maxLength={NAME_MAX}
            value={name}
            invalid={error !== null}
            onChange={e => { setName(e.target.value); setError(null); }}
          />
        </Field>
        {error ? <Hint tone="error">{error}</Hint> : <Hint>{note}</Hint>}
        <div className={styles.actions}>
          <Button type="button" variant="outlined" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={trimmed === '' || working}>{working ? 'Saving…' : confirmLabel}</Button>
        </div>
      </form>
    </SidePanel>
  );
}
