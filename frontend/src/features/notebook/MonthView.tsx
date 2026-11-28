import { CalendarGrid, monthCells } from '../../shared/ui';
import type { NoteSummary } from '../../lib/useNotebook';
import { NoteMeta } from './NoteMeta';
import { shortDayLabel } from './notebookDates';
import styles from './NotebookPage.module.css';

interface MonthViewProps {
  date: Date;
  summaries: Map<string, NoteSummary>;
  loaded: boolean;
  compact: boolean;
  onOpenDay: (key: string) => void;
}

const COMPACT_WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function MonthView({ date, summaries, loaded, compact, onOpenDay }: MonthViewProps) {
  const cells = monthCells(date.getFullYear(), date.getMonth());
  const monthNotes = cells.filter((cell) => !cell.outside && summaries.has(cell.key)).map((cell) => summaries.get(cell.key)!).reverse();
  const isNoted = (key: string): boolean => summaries.has(key);

  if (compact) {
    return (
      <div className={styles.mobileMonth}>
        <CalendarGrid cells={cells} variant="compact" weekdays={COMPACT_WEEKDAYS} filled={isNoted} onSelect={onOpenDay} />
        <span className={styles.sectionTitle}>Notes this month · {monthNotes.length}</span>
        {loaded && monthNotes.length === 0 && <span className={styles.mutedText}>No notes this month. Tap any day to write about it.</span>}
        <div className={styles.noteList}>
          {monthNotes.map((summary) => (
            <button key={summary.day} type="button" className={styles.noteCard} onClick={() => onOpenDay(summary.day)}>
              <span className={styles.noteCardDay}>{shortDayLabel(summary.day)}</span>
              <span className={styles.preview}>{summary.preview}</span>
              <NoteMeta summary={summary} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.monthWrap}>
      <CalendarGrid
        cells={cells}
        filled={isNoted}
        onSelect={onOpenDay}
        renderCell={(cell) => {
          const summary = summaries.get(cell.key);
          return summary && (
            <>
              <span className={styles.preview}>{summary.preview}</span>
              <NoteMeta summary={summary} />
            </>
          );
        }}
      />
      {loaded && monthNotes.length === 0 && (
        <div className={styles.emptyOverlay}>
          <span className={styles.sectionTitle}>No notes this month</span>
          <span className={styles.mutedText}>Click any day to write about it.</span>
        </div>
      )}
    </div>
  );
}
