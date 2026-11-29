import type { ReactNode } from 'react';
import type { CalendarCell } from './calendarCells';
import styles from './CalendarGrid.module.css';

export interface CalendarGridProps {
  cells: CalendarCell[];
  filled?: (key: string) => boolean;
  selectedKey?: string;
  renderCell?: (cell: CalendarCell) => ReactNode;
  onSelect?: (key: string) => void;
  variant?: 'month' | 'week' | 'compact';
  weekdays?: string[];
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarGrid({
  cells, filled, selectedKey, renderCell, onSelect, variant = 'month', weekdays = WEEKDAYS,
}: CalendarGridProps) {
  return (
    <div className={`${styles.grid} ${styles[variant]}`} role="grid">
      {variant !== 'week' && (
        <div className={`${styles.row} ${styles.headRow}`} role="row">
          {weekdays.map((name, index) => <div key={index} className={styles.weekday} role="columnheader">{name}</div>)}
        </div>
      )}
      {Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) => (
        <div key={week} className={styles.row} role="row">
          {cells.slice(week * 7, week * 7 + 7).map((cell, index) => {
            const classes = [
              styles.cell,
              cell.outside ? styles.outside : '',
              cell.today ? styles.today : '',
              filled?.(cell.key) ? styles.filled : '',
              cell.key === selectedKey ? styles.selected : '',
            ].filter(Boolean).join(' ');
            return (
              <button
                key={cell.key}
                type="button"
                role="gridcell"
                className={classes}
                aria-selected={cell.key === selectedKey || undefined}
                aria-current={cell.today ? 'date' : undefined}
                onClick={() => onSelect?.(cell.key)}
              >
                {variant === 'week' ? (
                  <span className={styles.cellHead}>
                    <span className={styles.cellWeekday}>{weekdays[index]}</span>
                    <span className={styles.dayNumber}>{cell.day}</span>
                  </span>
                ) : <span className={styles.dayNumber}>{cell.day}</span>}
                {variant === 'compact'
                  ? filled?.(cell.key) && <span className={styles.dot} aria-hidden="true" />
                  : renderCell?.(cell)}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
