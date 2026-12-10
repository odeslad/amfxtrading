// Spec 101: what each minute carried — every broker's pipe messages and its longest silence,
// and the messages the WebSocket dropped — so a freeze shows which part jammed.

export type PipeKind = 'ticks' | 'positions' | 'account';
export type WsDrop = 'skip' | 'cut';

interface BrokerMinute {
  ticks: number;
  positions: number;
  account: number;
  maxGapMs: number;
  lastAt: number | null;
}

export interface PipeMinute {
  broker: string;
  ticks: number;
  positions: number;
  account: number;
  maxGapS: number;
}

export interface LoadMinute {
  pipes: PipeMinute[];
  wsSkipped: number;
  wsCut: number;
}

const brokers = new Map<string, BrokerMinute>();
let wsSkipped = 0;
let wsCut = 0;

export function notePipe(broker: string, kind: PipeKind, now: number = Date.now()): void {
  let minute = brokers.get(broker);
  if (!minute) {
    minute = { ticks: 0, positions: 0, account: 0, maxGapMs: 0, lastAt: null };
    brokers.set(broker, minute);
  }
  minute[kind] += 1;
  if (minute.lastAt !== null) minute.maxGapMs = Math.max(minute.maxGapMs, now - minute.lastAt);
  minute.lastAt = now;
}

export function noteWsDrop(kind: WsDrop): void {
  if (kind === 'skip') wsSkipped += 1;
  else wsCut += 1;
}

const seconds = (ms: number): number => Math.round(ms / 100) / 10;

// The minute's figures, then counted from zero. The silence still running at `now` counts too,
// so a broker that sent nothing all minute reports how long it has been quiet.
export function takeMinute(now: number = Date.now()): LoadMinute {
  const pipes: PipeMinute[] = [];
  for (const [broker, minute] of brokers) {
    const running = minute.lastAt === null ? 0 : now - minute.lastAt;
    pipes.push({
      broker, ticks: minute.ticks, positions: minute.positions, account: minute.account,
      maxGapS: seconds(Math.max(minute.maxGapMs, running)),
    });
    minute.ticks = 0;
    minute.positions = 0;
    minute.account = 0;
    minute.maxGapMs = 0;
  }
  const result = { pipes: pipes.sort((a, b) => a.broker.localeCompare(b.broker)), wsSkipped, wsCut };
  wsSkipped = 0;
  wsCut = 0;
  return result;
}

export function resetLoadMeter(): void {
  brokers.clear();
  wsSkipped = 0;
  wsCut = 0;
}
