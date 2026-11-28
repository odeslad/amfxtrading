import { useRef, useState, type DragEvent } from 'react';
import { ProgressBar } from '../Data/Data';
import { IconUpload } from '../icons';
import styles from './ImageDrop.module.css';

export interface ImageDropProps {
  onFile: (file: File) => void;
  progress?: number | null;
  error?: string | null;
  hint?: string;
  compact?: boolean;
  disabled?: boolean;
}

const ACCEPT = 'image/png,image/jpeg,image/webp';

export function ImageDrop({ onFile, progress = null, error = null, hint = 'PNG · JPEG · WebP · 10 MB', compact = false, disabled = false }: ImageDropProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const busy = progress !== null;
  const inactive = disabled || busy;

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (inactive) return;
    event.preventDefault();
    setDragging(true);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file && !inactive) onFile(file);
  }

  function handleChoose(files: FileList | null) {
    const file = files?.[0];
    if (file) onFile(file);
    if (inputRef.current) inputRef.current.value = '';
  }

  const classes = [styles.drop, compact ? styles.compact : '', dragging ? styles.dragging : '', error ? styles.error : '', inactive ? styles.inactive : '']
    .filter(Boolean).join(' ');

  return (
    <div className={classes} onDragOver={handleDragOver} onDragLeave={() => setDragging(false)} onDrop={handleDrop}>
      <input ref={inputRef} type="file" accept={ACCEPT} className={styles.input} tabIndex={-1} onChange={(event) => handleChoose(event.target.files)} />
      {busy ? (
        <div className={styles.progress}>
          <span>Uploading…</span>
          <ProgressBar value={progress} />
        </div>
      ) : (
        <button type="button" className={styles.choose} disabled={disabled} onClick={() => inputRef.current?.click()}>
          <IconUpload size={16} />
          {compact ? <span>Add</span> : (
            <span>Drop, paste or <span className={styles.link}>choose</span> an image<br />{hint}</span>
          )}
        </button>
      )}
      {error && !busy && <span className={styles.message} role="alert">{error}</span>}
    </div>
  );
}
