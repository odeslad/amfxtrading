import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Button, Hint, ImageDrop, Loading, SaveStatus } from '../../shared/ui';
import { useAutosave } from '../../lib/useAutosave';
import { errorMessage } from '../../lib/api';
import {
  deleteScreenshot, fetchNote, saveNote, screenshotUrl, uploadScreenshot,
  type Note, type NoteScreenshot, type NotebookTrade,
} from '../../lib/useNotebook';
import { addToast } from '../../lib/toast';
import { IconLink } from '../../shared/ui/icons';
import { LinkedTrades } from './LinkedTrades';
import { LinkTradesPanel } from './LinkTradesPanel';
import { ScreenshotViewer } from './ScreenshotViewer';
import styles from './DayNote.module.css';

const NoteEditor = lazy(() => import('./editor/NoteEditor').then((module) => ({ default: module.NoteEditor })));

interface DayNoteProps {
  day: string;
  compact: boolean;
}

const TEXT_MAX = 20_000;
const MAX_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const pad = (value: number): string => String(value).padStart(2, '0');

const savedAt = (iso: string): string => {
  const date = new Date(iso);
  return `Saved ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

function rejectReason(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'The screenshot must be a PNG, JPEG or WebP image';
  if (file.size > MAX_BYTES) return 'The screenshot must be at most 10 MB';
  return null;
}

export function DayNote({ day, compact }: DayNoteProps) {
  const [note, setNote] = useState<Note | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [trades, setTrades] = useState<NotebookTrade[]>([]);
  const [screenshots, setScreenshots] = useState<NoteScreenshot[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [lastSaved, setLastSaved] = useState('');
  const [linking, setLinking] = useState(false);

  useEffect(() => {
    const ac = new AbortController();
    fetchNote(day, ac.signal)
      .then((loaded) => {
        setNote(loaded);
        setText(loaded.text);
        setTrades(loaded.trades);
        setScreenshots(loaded.screenshots);
        setLastSaved(loaded.updatedAt);
      })
      .catch((err: unknown) => {
        if (!ac.signal.aborted) setLoadError(errorMessage(err));
      });
    return () => ac.abort();
  }, [day]);

  const draft = useMemo(() => ({ text, tickets: trades.map((trade) => trade.ticket) }), [text, trades]);
  const autosave = useAutosave(draft, {
    enabled: note !== null,
    validate: (value) => (value.text.length > TEXT_MAX ? `at most ${TEXT_MAX} characters` : null),
    save: async (value) => {
      const saved = await saveNote(day, value);
      setLastSaved(saved.updatedAt);
    },
  });

  useEffect(() => {
    if (note === null || progress !== null) return;
    function handlePaste(event: ClipboardEvent) {
      const file = Array.from(event.clipboardData?.files ?? []).find((item) => item.type.startsWith('image/'));
      if (!file) return;
      event.preventDefault();
      void handleUpload(file);
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  });

  async function handleUpload(file: File) {
    const reason = rejectReason(file);
    if (reason) {
      setUploadError(reason);
      return;
    }
    setUploadError(null);
    setProgress(0);
    try {
      const screenshot = await uploadScreenshot(day, file, setProgress);
      setScreenshots((current) => [...current, screenshot]);
    } catch (err) {
      setUploadError(errorMessage(err));
    } finally {
      setProgress(null);
    }
  }

  async function handleDelete(screenshot: NoteScreenshot) {
    try {
      await deleteScreenshot(screenshot.id);
      const remaining = screenshots.filter((item) => item.id !== screenshot.id);
      setScreenshots(remaining);
      setViewerIndex(remaining.length === 0 ? null : Math.min(viewerIndex ?? 0, remaining.length - 1));
    } catch (err) {
      addToast(errorMessage(err, 'Could not delete the screenshot'), 'error');
    }
  }

  function handleLinkSave(selected: NotebookTrade[]) {
    setTrades(selected);
    setLinking(false);
  }

  function handleRemoveTrade(ticket: number) {
    setTrades((current) => current.filter((trade) => trade.ticket !== ticket));
  }

  if (loadError) return <Hint tone="error">{loadError}</Hint>;
  if (note === null) return <Loading />;

  const status = autosave.state === 'idle'
    ? <span className={styles.savedText}>{lastSaved ? savedAt(lastSaved) : 'Nothing written yet'}</span>
    : <SaveStatus state={autosave.state} error={autosave.error} onRetry={autosave.retry} />;

  return (
    <div className={styles.panel}>
      <div className={styles.sectionHead}>
        <span className={styles.sectionTitle}>Note</span>
        {status}
      </div>
      <div className={styles.noteField}>
        <Suspense fallback={<Loading />}>
          <NoteEditor
            initialMarkdown={note.text}
            label="Note for the day"
            placeholder="Write about this day…"
            invalid={text.length > TEXT_MAX}
            compact={compact}
            onChange={setText}
            onBlur={autosave.flush}
          />
        </Suspense>
      </div>

      <div className={styles.block}>
        <div className={styles.sectionHead}>
          <span className={styles.sectionTitle}>Linked trades{trades.length > 0 && ` · ${trades.length}`}</span>
          <Button variant="outlined" size={compact ? 'lg' : 'md'} onClick={() => setLinking(true)}><IconLink size={12} />{compact ? 'Link' : 'Link trades'}</Button>
        </div>
        {trades.length > 0
          ? <LinkedTrades trades={trades} onRemove={handleRemoveTrade} />
          : <span className={styles.mutedText}>No trades linked. Use Link trades to pick the ones this note talks about.</span>}
      </div>

      <div className={styles.block}>
        <span className={styles.sectionTitle}>Screenshots{screenshots.length > 0 && ` · ${screenshots.length}`}</span>
        <div className={compact ? styles.thumbGrid : styles.thumbRow}>
          {screenshots.map((screenshot, index) => (
            <button key={screenshot.id} type="button" className={styles.thumb} onClick={() => setViewerIndex(index)} aria-label={`Open ${screenshot.originalName}`}>
              <img src={screenshotUrl(screenshot.id)} alt="" loading="lazy" />
            </button>
          ))}
          <ImageDrop compact={compact} onFile={(file) => void handleUpload(file)} progress={progress} error={uploadError} />
        </div>
      </div>

      {linking && <LinkTradesPanel open day={day} linked={trades} onSave={handleLinkSave} onClose={() => setLinking(false)} />}

      {viewerIndex !== null && (
        <ScreenshotViewer
          screenshots={screenshots}
          index={viewerIndex}
          onIndexChange={setViewerIndex}
          onDelete={handleDelete}
          onClose={() => setViewerIndex(null)}
        />
      )}
    </div>
  );
}
