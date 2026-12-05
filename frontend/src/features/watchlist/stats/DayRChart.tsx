import { useState } from 'react';
import type { DayTotal } from './statsMath';
import { rLabel, shortDay } from './statsRange';
import styles from './StatsCharts.module.css';

interface DayRChartProps {
  days: DayTotal[];
}

const MIN_SCALE_R = 1;

export function DayRChart({ days }: DayRChartProps) {
  const [hovered, setHovered] = useState<DayTotal | null>(null);
  const scale = Math.max(MIN_SCALE_R, ...days.map(d => Math.abs(d.r)));
  const height = (r: number): string => `${(Math.abs(r) / scale) * 100}%`;

  return (
    <div className={styles.chart}>
      <div className={styles.head}>
        <span className={styles.title}>Day R · {days.length} days</span>
        <span className={styles.hover}>{hovered ? `${shortDay(hovered.day)} · ${rLabel(hovered.r)}` : 'Hover a bar'}</span>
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
              title={`${shortDay(d.day)} · ${rLabel(d.r)}`}
              onMouseEnter={() => setHovered(d)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => setHovered(d)}
            >
              <div className={styles.upper}>{d.r > 0 && <div className={styles.barUp} style={{ height: height(d.r) }} />}</div>
              <div className={styles.lower}>{d.r < 0 && <div className={styles.barDown} style={{ height: height(d.r) }} />}</div>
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
