import { db } from '../db/client';
import { tradingDayAt, type TradingDay } from '../services/trading-day';

// Spec 068: Day P&L = equity − equity at the start of the trading day − balance operations since.
// Operations are compared by their sum, not by their time: the EA's times come in broker time
// and its offset is not reliable without quotes.

export interface DayStart {
  equity: number;
  takenAt: Date;
  operations: number;
}

export interface DayPnlDb {
  load(broker: string, day: Date): Promise<DayStart | null>;
  hasAny(broker: string): Promise<boolean>;
  // Never overwrites; answers the stored row.
  insert(broker: string, day: Date, start: DayStart): Promise<DayStart>;
  sumOperations(broker: string, from: Date): Promise<number>;
}

// A broker without any stored start waits for the next day with the previous calculation.
export type DayPnlValue = number | null | 'not-started';

interface Entry {
  day: TradingDay;
  phase: 'load' | 'take' | 'wait' | 'ready';
  equity: number | null;
  takenAt: Date | null;
  startOperations: number | null;
  operations: number | null;
  busy: boolean;
  retryAt: number;
}

const RETRY_MS = 5_000;
const OPERATIONS_WINDOW_MS = 48 * 3_600_000;

const windowFrom = (takenAt: Date): Date => new Date(takenAt.getTime() - OPERATIONS_WINDOW_MS);
const isValidEquity = (equity: number): boolean => Number.isFinite(equity) && equity > 0;

export function createDayPnl(store: DayPnlDb, now: () => number = Date.now, log: (line: string) => void = console.log) {
  const entries = new Map<string, Entry>();

  const logFailure = (broker: string, err: unknown): void =>
    log(`[DAYPNL] ${broker} failed: ${err instanceof Error ? err.message : String(err)}`);

  const newEntry = (day: TradingDay, phase: Entry['phase']): Entry => ({
    day, phase, equity: null, takenAt: null, startOperations: null, operations: null, busy: false, retryAt: 0,
  });

  const adopt = async (broker: string, entry: Entry, start: DayStart): Promise<void> => {
    const operations = await store.sumOperations(broker, windowFrom(start.takenAt));
    entry.equity = start.equity;
    entry.takenAt = start.takenAt;
    entry.startOperations = start.operations;
    entry.operations = operations;
    entry.phase = 'ready';
  };

  const run = async (broker: string, entry: Entry, job: () => Promise<void>): Promise<void> => {
    if (entry.busy || now() < entry.retryAt) return;
    entry.busy = true;
    try {
      await job();
    } catch (err) {
      entry.retryAt = now() + RETRY_MS;
      logFailure(broker, err);
    } finally {
      entry.busy = false;
    }
  };

  const load = (broker: string, entry: Entry): Promise<void> => run(broker, entry, async () => {
    const stored = await store.load(broker, entry.day.day);
    if (stored) await adopt(broker, entry, stored);
    else entry.phase = (await store.hasAny(broker)) ? 'take' : 'wait';
  });

  const save = (broker: string, entry: Entry, equity: number, takenAt: Date): Promise<void> => run(broker, entry, async () => {
    entry.startOperations ??= await store.sumOperations(broker, windowFrom(takenAt));
    const stored = await store.insert(broker, entry.day.day, { equity, takenAt, operations: entry.startOperations });
    await adopt(broker, entry, stored);
    log(`[DAYPNL] ${broker} day started`);
  });

  const valueOf = (entry: Entry | undefined, equity: number): DayPnlValue => {
    if (!entry || !isValidEquity(equity)) return null;
    if (entry.phase === 'wait') return 'not-started';
    if (entry.equity === null) return null;
    const moved = entry.operations === null || entry.startOperations === null ? 0 : entry.operations - entry.startOperations;
    return equity - entry.equity - moved;
  };

  const update = (broker: string, equity: number): DayPnlValue => {
    if (!isValidEquity(equity)) return null;
    const day = tradingDayAt(now());
    let entry = entries.get(broker);
    if (!entry || entry.day.start !== day.start) {
      entry = newEntry(day, entry ? 'take' : 'load');
      entries.set(broker, entry);
    }
    if (entry.phase === 'load') void load(broker, entry);
    if (entry.phase === 'take') {
      entry.equity ??= equity;
      entry.takenAt ??= new Date(now());
      void save(broker, entry, entry.equity, entry.takenAt);
    }
    return valueOf(entry, equity);
  };

  const peek = (broker: string, equity: number): DayPnlValue => valueOf(entries.get(broker), equity);

  const refreshOperations = async (broker: string): Promise<void> => {
    const entry = entries.get(broker);
    if (entry?.phase !== 'ready' || entry.takenAt === null) return;
    try {
      entry.operations = await store.sumOperations(broker, windowFrom(entry.takenAt));
    } catch (err) {
      logFailure(broker, err);
    }
  };

  return { update, peek, refreshOperations };
}

const prismaStore: DayPnlDb = {
  load: (broker, day) => db.accountDayStart.findUnique({ where: { broker_day: { broker, day } } }),
  hasAny: async broker => (await db.accountDayStart.findFirst({ where: { broker }, select: { id: true } })) !== null,
  insert: async (broker, day, start) => {
    await db.accountDayStart.createMany({ data: [{ broker, day, ...start }], skipDuplicates: true });
    return db.accountDayStart.findUniqueOrThrow({ where: { broker_day: { broker, day } } });
  },
  sumOperations: async (broker, from) => {
    const sum = await db.balanceOperation.aggregate({ where: { broker, time: { gte: from } }, _sum: { amount: true } });
    return sum._sum.amount ?? 0;
  },
};

export const dayPnl = createDayPnl(prismaStore);
