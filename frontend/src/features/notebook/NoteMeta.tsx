import { IconImage, IconLink } from '../../shared/ui/icons';
import type { NoteSummary } from '../../lib/useNotebook';
import styles from './NotebookPage.module.css';

interface NoteMetaProps {
  summary: NoteSummary;
}

export function NoteMeta({ summary }: NoteMetaProps) {
  if (!summary.tradeCount && !summary.screenshotCount) return null;
  return (
    <span className={styles.meta}>
      {summary.tradeCount > 0 && <span title="Linked trades"><IconLink size={11} />{summary.tradeCount}</span>}
      {summary.screenshotCount > 0 && <span title="Screenshots"><IconImage size={11} />{summary.screenshotCount}</span>}
    </span>
  );
}
