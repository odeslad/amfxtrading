import { useState } from 'react';
import type { DayTotal } from './statsMath';
import { rLabel, shortDay } from './statsRange';
import styles from './StatsCharts.module.css';

interface DayRChartProps {
  days: DayTotal[];
  /** Spec 083: a second value per day drawn as a tick (the list next to the engine). */
  marks?: Map<string, number>;
  title?: string;
}

const MIN_SCALE_R = 1;

export function DayRChart({ days, marks, title = 'Day R' }: DayRChartProps) {
  const [hovered, setHovered] = useState<DayTotal | null>(null);
  const scale = Math.max(MIN_SCALE_R, ...days.map(d => Math.abs(d.r)), ...[...(marks?.values() ?? [])].map(Math.abs));
  const markTop = (r: number): string => `${50 - (r / scale) * 50}%`;
  const hoverText = (d: DayTotal): string => {
    const mark = marks?.get(d.day);
    return `${shortDay(d.day)} · ${rLabel(d.r)}${mark === undefined ? '' : ` · list ${rLabel(mark)}`}`;
  };
  const height = (r: number): string => `${(Math.abs(r) / scale) * 100}%`;

  return (
    <div className={styles.chart}>
      <div className={styles.head}>
        <span className={styles.title}>{title} · {days.length} days</span>
        <span className={styles.hover}>{hovered ? hoverText(hovered) : 'Hover a bar'}</span>
      </div>
      <div className={styles.plot}>
        <div className={styles.axis} aria-hidden="true">
          <span>+{scale.toFixed(1)}R</span><span>0</span><span>-{scale.toFixed(1)}R</span>
        </div>
        <div className={styles.bars} role="img" aria-label={`Day R of ${days.length} days`}>
          {days.map(d => (
            <div
              key={d.day}
              className={styles.column}
              title={hoverText(d)}
              onMouseEnter={() => setHovered(d)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => setHovered(d)}
            >
              <div className={styles.upper}>{d.r > 0 && <div className={styles.barUp} style={{ height: height(d.r) }} />}</div>
              <div className={styles.lower}>{d.r < 0 && <div className={styles.barDown} style={{ height: height(d.r) }} />}</div>
              {marks?.has(d.day) && <div className={styles.mark} style={{ top: markTop(marks.get(d.day) ?? 0) }} />}
            </div>
          ))}
        </div>
      </div>
      <div className={styles.labels}>
        {days.map(d => <span key={d.day}>{shortDay(d.day)}</span>)}
      </div>
    </div>
  );
}
