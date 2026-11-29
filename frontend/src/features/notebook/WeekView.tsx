import { CalendarGrid, weekCells } from '../../shared/ui';
import type { NoteSummary } from '../../lib/useNotebook';
import { NoteMeta } from './NoteMeta';
import { NoteText } from './NoteText';
import styles from './NotebookPage.module.css';

interface WeekViewProps {
  date: Date;
  summaries: Map<string, NoteSummary>;
  onOpenDay: (key: string) => void;
}

export function WeekView({ date, summaries, onOpenDay }: WeekViewProps) {
  return (
    <CalendarGrid
      cells={weekCells(date)}
      variant="week"
      filled={(key) => summaries.has(key)}
      onSelect={onOpenDay}
      renderCell={(cell) => {
        const summary = summaries.get(cell.key);
        if (!summary) return <span className={styles.mutedText}>No note</span>;
        return (
          <>
            <NoteText text={summary.text} />
            <NoteMeta summary={summary} />
          </>
        );
      }}
    />
  );
}
