import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Hint, IconButton, Segmented, dayKey, monthCells, startOfWeek, weekCells } from '../../shared/ui';
import { IconChevron } from '../../shared/ui/icons';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { useNoteSummaries, type NoteSummary } from '../../lib/useNotebook';
import { DayNote } from './DayNote';
import { MonthView } from './MonthView';
import { WeekView } from './WeekView';
import { parseDayKey, shiftDate, viewLabel, type NotebookView } from './notebookDates';
import styles from './NotebookPage.module.css';

const VIEW_OPTIONS: { value: NotebookView; label: string }[] = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
];

const isView = (value: string | null): value is NotebookView => value === 'month' || value === 'week' || value === 'day';

function rangeOf(date: Date, view: NotebookView): { from: string; to: string } {
  if (view === 'day') return { from: dayKey(date), to: dayKey(date) };
  const cells = view === 'month' ? monthCells(date.getFullYear(), date.getMonth()) : weekCells(date);
  return { from: cells[0]!.key, to: cells[cells.length - 1]!.key };
}

export function NotebookPage() {
  const [params, setParams] = useSearchParams();
  const compact = useMediaQuery('(max-width: 768px)');
  const rawView = params.get('view');
  const view: NotebookView = isView(rawView) ? rawView : 'month';
  const date = parseDayKey(params.get('date')) ?? new Date();
  const { from, to } = rangeOf(date, view);
  const { summaries, error } = useNoteSummaries(from, to);
  const byDay = useMemo(() => new Map<string, NoteSummary>((summaries ?? []).map((summary) => [summary.day, summary])), [summaries]);

  function navigate(nextView: NotebookView, nextDate: Date) {
    const anchor = nextView === 'week' ? startOfWeek(nextDate) : nextDate;
    setParams({ view: nextView, date: dayKey(anchor) });
  }

  function handleOpenDay(key: string) {
    navigate('day', parseDayKey(key) ?? date);
  }

  const label = viewLabel(date, view, compact);
  const viewSwitch = <Segmented label="Notebook view" options={VIEW_OPTIONS} value={view} onChange={(next) => navigate(next, date)} />;
  const today = <Button variant="outlined" onClick={() => navigate(view, new Date())}>Today</Button>;
  const previous = <IconButton icon={<IconChevron direction="left" />} label="Previous" onClick={() => navigate(view, shiftDate(date, view, -1))} />;
  const next = <IconButton icon={<IconChevron />} label="Next" onClick={() => navigate(view, shiftDate(date, view, 1))} />;

  return (
    <div className={styles.page}>
      {compact ? (
        <div className={styles.mobileToolbar}>
          <div className={styles.toolbarRow}>{viewSwitch}{today}</div>
          <div className={styles.toolbarRow}>{previous}<span className={styles.title}>{label}</span>{next}</div>
        </div>
      ) : (
        <div className={styles.toolbar}>
          {viewSwitch}
          {previous}
          {next}
          {today}
          <span className={styles.title}>{label}</span>
        </div>
      )}

      {error && <Hint tone="error">{error}</Hint>}

      {view === 'month' && <MonthView date={date} summaries={byDay} loaded={summaries !== null} compact={compact} onOpenDay={handleOpenDay} />}
      {view === 'week' && <WeekView date={date} summaries={byDay} onOpenDay={handleOpenDay} />}
      {view === 'day' && <DayNote key={dayKey(date)} day={dayKey(date)} compact={compact} />}
    </div>
  );
}
