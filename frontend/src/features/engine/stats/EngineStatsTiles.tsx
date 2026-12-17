import type { ReactNode } from 'react';
import { rLabel, shortDay } from '../../watchlist/stats/statsRange';
import type { DayTotal } from '../../watchlist/stats/statsMath';
import type { EngineFigures } from './engineStatsMath';
import styles from './EngineStats.module.css';

type Tone = 'up' | 'down' | undefined;

const toneOf = (n: number | null | undefined): Tone => (n === null || n === undefined || n === 0 ? undefined : n > 0 ? 'up' : 'down');
const rText = (r: number | null): string => (r === null ? '—' : rLabel(r));
const dayText = (d: DayTotal | null): string => (d === null ? '—' : `${rLabel(d.r)} · ${shortDay(d.day)}`);
const signed = (n: number, unit = ''): string => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(unit === 'R' ? 2 : 0)}${unit}`;

interface TileProps {
  label: string;
  value: ReactNode;
  tone?: Tone;
  list?: string;
  gap?: number | null;
  gapUnit?: string;
}

function Tile({ label, value, tone, list, gap, gapUnit = '' }: TileProps) {
  return (
    <div className={styles.tile}>
      <span className={styles.tileLabel}>{label}</span>
      <span className={`${styles.tileValue} ${tone ? styles[tone] : ''}`}>{value}</span>
      {list !== undefined && (
        <span className={styles.tileList}>
          List {list}
          {gap !== null && gap !== undefined && <> · gap <span className={toneOf(gap) ? styles[toneOf(gap) as 'up' | 'down'] : undefined}>{signed(gap, gapUnit)}</span></>}
        </span>
      )}
    </div>
  );
}

const diff = (a: number | null, b: number | null): number | null => (a === null || b === null ? null : Math.round((a - b) * 100) / 100);

// Spec 083: the engine's figures, each with the list's value and the gap. Spec 102: the list is the watchlist's.
export function EngineStatsTiles({ figures }: { figures: EngineFigures }) {
  const { engine, list, money } = figures;
  return (
    <div className={styles.tiles}>
      <Tile label="Total R" value={rLabel(engine.total)} tone={toneOf(engine.total)} list={rLabel(list.total)} gap={diff(engine.total, list.total)} gapUnit="R" />
      <Tile label="Trades" value={engine.trades} />
      <Tile label="Win rate" value={engine.winRate === null ? '—' : `${engine.winRate}%`} list={list.winRate === null ? '—' : `${list.winRate}%`} gap={diff(engine.winRate, list.winRate)} gapUnit=" pts" />
      <Tile label="Avg R / trade" value={rText(engine.avgPerTrade)} tone={toneOf(engine.avgPerTrade)} list={rText(list.avgPerTrade)} gap={diff(engine.avgPerTrade, list.avgPerTrade)} gapUnit="R" />
      <Tile label="Positive days" value={engine.positive} list={String(list.positive)} gap={engine.positive - list.positive} />
      <Tile label="Negative days" value={engine.negative} list={String(list.negative)} gap={null} />
      <Tile label="Best day" value={dayText(engine.best)} tone={toneOf(engine.best?.r)} list={dayText(list.best)} />
      <Tile label="Worst day" value={dayText(engine.worst)} tone={toneOf(engine.worst?.r)} list={dayText(list.worst)} />
      <Tile
        label="Money"
        value={money.length === 0 ? '—' : money.map(m => <span key={m.broker} className={styles.money}>{money.length > 1 && `${m.broker.toUpperCase()} `}<span className={toneOf(m.money) ? styles[toneOf(m.money) as 'up' | 'down'] : undefined}>{m.money.toFixed(2)}</span></span>)}
      />
    </div>
  );
}
