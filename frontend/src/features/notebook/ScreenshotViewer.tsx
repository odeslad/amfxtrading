import { useEffect, useState } from 'react';
import { Button, ConfirmDialog, IconButton } from '../../shared/ui';
import { IconChevron, IconCross } from '../../shared/ui/icons';
import { screenshotUrl, type NoteScreenshot } from '../../lib/useNotebook';
import { formatBytes } from './tradeFormat';
import styles from './DayNote.module.css';

interface ScreenshotViewerProps {
  screenshots: NoteScreenshot[];
  index: number;
  onIndexChange: (index: number) => void;
  onDelete: (screenshot: NoteScreenshot) => Promise<void>;
  onClose: () => void;
}

export function ScreenshotViewer({ screenshots, index, onIndexChange, onDelete, onClose }: ScreenshotViewerProps) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const screenshot = screenshots[index];
  const count = screenshots.length;

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (confirming) return;
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft' && count > 1) onIndexChange((index - 1 + count) % count);
      if (event.key === 'ArrowRight' && count > 1) onIndexChange((index + 1) % count);
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [confirming, count, index, onClose, onIndexChange]);

  if (!screenshot) return null;

  async function handleConfirmDelete() {
    if (!screenshot) return;
    setDeleting(true);
    try {
      await onDelete(screenshot);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  }

  return (
    <div className={styles.viewer} role="dialog" aria-modal="true" aria-label="Screenshot">
      <div className={styles.viewerBar}>
        <span className={styles.viewerInfo}>{index + 1} / {count} · {screenshot.originalName} · {formatBytes(screenshot.sizeBytes)}</span>
        <div className={styles.viewerActions}>
          <Button variant="danger" onClick={() => setConfirming(true)}>Delete</Button>
          <IconButton icon={<IconCross />} label="Close" onClick={onClose} />
        </div>
      </div>
      <div className={styles.viewerStage}>
        {count > 1 && <IconButton icon={<IconChevron direction="left" />} label="Previous screenshot" onClick={() => onIndexChange((index - 1 + count) % count)} />}
        <img className={styles.viewerImage} src={screenshotUrl(screenshot.id)} alt={screenshot.originalName} />
        {count > 1 && <IconButton icon={<IconChevron />} label="Next screenshot" onClick={() => onIndexChange((index + 1) % count)} />}
      </div>
      <ConfirmDialog
        open={confirming}
        title="Delete screenshot"
        description={screenshot.originalName}
        confirmLabel="Delete"
        confirmingLabel="Deleting…"
        confirming={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
