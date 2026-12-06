import { db } from '../db/client';

// Spec 079: what the engine did and why, kept 30 days and sent live over WS.

export const ENGINE_ACTIONS = ['open', 'place', 'fill', 'cancel', 'close', 'done', 'skip', 'reject', 'fail', 'settings'] as const;
export type EngineAction = (typeof ENGINE_ACTIONS)[number];

const KEEP_MS = 30 * 86_400_000;
const PRUNE_EVERY_MS = 3_600_000;

export interface EngineEventInput {
  broker?: string | null;
  symbol?: string | null;
  crossAt?: Date | null;
  direction?: string | null;
  action: EngineAction;
  detail: string;
}

export interface EngineEventRow {
  id: number;
  at: Date;
  broker: string | null;
  symbol: string | null;
  crossAt: Date | null;
  direction: string | null;
  action: string;
  detail: string;
}

let listener: ((event: EngineEventRow) => void) | null = null;

export function onEngineEvent(fn: (event: EngineEventRow) => void): void {
  listener = fn;
}

const logLine = ({ broker, symbol, crossAt, action, detail }: EngineEventInput): string =>
  `[ENGINE] ${broker ?? '-'} ${symbol ?? '-'}${crossAt ? ` signal=${crossAt.toISOString()}` : ''} ${action} ${detail}`;

// Never throws: a failed insert must not stop the engine.
export async function recordEngineEvent(input: EngineEventInput): Promise<void> {
  console.log(logLine(input));
  try {
    const row = await db.engineEvent.create({
      data: {
        broker: input.broker ?? null, symbol: input.symbol ?? null, crossAt: input.crossAt ?? null,
        direction: input.direction ?? null, action: input.action, detail: input.detail,
      },
    });
    listener?.(row);
  } catch (err) {
    console.error('[ENGINE] event not stored:', err instanceof Error ? err.message : String(err));
  }
}

export interface EngineEventsQuery {
  broker?: string;
  before?: number;
  limit: number;
}

export function listEngineEvents({ broker, before, limit }: EngineEventsQuery): Promise<EngineEventRow[]> {
  return db.engineEvent.findMany({
    where: { ...(broker ? { broker } : {}), ...(before ? { id: { lt: before } } : {}) },
    orderBy: { id: 'desc' },
    take: limit,
  });
}

export async function pruneEngineEvents(now = Date.now()): Promise<number> {
  const { count } = await db.engineEvent.deleteMany({ where: { at: { lt: new Date(now - KEEP_MS) } } });
  return count;
}

export function startEngineEventsPruning(): void {
  const prune = () => pruneEngineEvents()
    .then(count => { if (count > 0) console.log(`[ENGINE] ${count} events older than 30 days deleted`); })
    .catch((err: unknown) => console.error('[ENGINE] prune failed:', err instanceof Error ? err.message : String(err)));
  void prune();
  setInterval(prune, PRUNE_EVERY_MS);
}
