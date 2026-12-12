import type { ReactNode } from 'react';
import { StatStrip, StatTile, type Tone } from '../../../shared/ui';
import type { DayTotal, StatsSummary as Summary } from './statsMath';
import { rLabel, shortDay } from './statsRange';

interface StatsSummaryProps {
  summary: Summary;
  /** Tiles a strategy adds after the shared ones. */
  extra?: ReactNode;
}

const toneOf = (r: number | null): Tone => (r === null || r === 0 ? 'neutral' : r > 0 ? 'green' : 'red');
const dayText = (d: DayTotal | null): string => (d === null ? '—' : `${rLabel(d.r)} · ${shortDay(d.day)}`);

export function StatsSummary({ summary, extra }: StatsSummaryProps) {
  return (
    <StatStrip>
      <StatTile label="Total" value={rLabel(summary.total)} tone={toneOf(summary.total)} />
      <StatTile label="Avg / day" value={summary.average === null ? '—' : rLabel(summary.average)} tone={toneOf(summary.average)} />
      <StatTile label="Positive days" value={summary.positive} />
      <StatTile label="Negative days" value={summary.negative} />
      <StatTile label="Best day" value={dayText(summary.best)} tone={toneOf(summary.best?.r ?? null)} />
      <StatTile label="Worst day" value={dayText(summary.worst)} tone={toneOf(summary.worst?.r ?? null)} />
      {extra}
    </StatStrip>
  );
}
