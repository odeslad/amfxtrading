import { db } from '../db/client';
import { tradingDayAt, tradingMonthAt, tradingWeekAt, type TradingDay } from '../services/trading-day';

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
  // Never overwrites; answers the stored row.
  insert(broker: string, day: Date, start: DayStart): Promise<DayStart>;
  sumOperations(broker: string, from: Date): Promise<number>;
  // Spec 069: the first stored start with day in [from, to], and whether any exists before from.
  firstStart(broker: string, from: Date, to: Date): Promise<(DayStart & { day: Date }) | null>;
  hasStartBefore(broker: string, before: Date): Promise<boolean>;
  // Equity of the daily balances snapshot of a UTC day.
  snapshotEquity(broker: string, day: Date): Promise<number | null>;
}

export interface PnlValues {
  day: number | null;
  week: number | null;
  month: number | null;
}

interface PeriodStart {
  equity: number;
  takenAt: Date;
  startOperations: number;
  operations: number;
}

interface Periods {
  dayStart: number;
  week: PeriodStart | null;
  month: PeriodStart | null;
}


interface Entry {
  day: TradingDay;
  phase: 'load' | 'take' | 'ready';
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
  const periods = new Map<string, Periods>();
  const resolving = new Map<string, number>();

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
    else entry.phase = 'take';
  });

  const save = (broker: string, entry: Entry, equity: number, takenAt: Date): Promise<void> => run(broker, entry, async () => {
    entry.startOperations ??= await store.sumOperations(broker, windowFrom(takenAt));
    const stored = await store.insert(broker, entry.day.day, { equity, takenAt, operations: entry.startOperations });
    await adopt(broker, entry, stored);
    log(`[DAYPNL] ${broker} day started`);
  });

  // Spec 069: the first stored start of the period; before spec 068 existed, the snapshot of the day before.
  const resolvePeriod = async (broker: string, period: TradingDay, today: Date): Promise<PeriodStart | null> => {
    const first = await store.firstStart(broker, period.day, today);
    const late = !first || first.day.getTime() !== period.day.getTime();
    if (late && !(await store.hasStartBefore(broker, period.day))) {
      const equity = await store.snapshotEquity(broker, new Date(period.day.getTime() - 86_400_000));
      if (equity !== null && isValidEquity(equity)) {
        const takenAt = new Date(period.start);
        const operations = await store.sumOperations(broker, windowFrom(takenAt));
        return { equity, takenAt, startOperations: operations, operations };
      }
    }
    if (!first) return null;
    const operations = await store.sumOperations(broker, windowFrom(first.takenAt));
    return { equity: first.equity, takenAt: first.takenAt, startOperations: first.operations, operations };
  };

  const resolvePeriods = async (broker: string, entry: Entry): Promise<void> => {
    const key = entry.day.start;
    if (periods.get(broker)?.dayStart === key || (resolving.get(broker) ?? 0) > now()) return;
    resolving.set(broker, now() + RETRY_MS);
    try {
      const week = await resolvePeriod(broker, tradingWeekAt(key), entry.day.day);
      const month = await resolvePeriod(broker, tradingMonthAt(key), entry.day.day);
      periods.set(broker, { dayStart: key, week, month });
      resolving.delete(broker);
    } catch (err) {
      logFailure(broker, err);
    }
  };

  const periodValue = (start: PeriodStart | null | undefined, equity: number): number | null =>
    start ? equity - start.equity - (start.operations - start.startOperations) : null;

  const valuesOf = (broker: string, entry: Entry | undefined, equity: number): PnlValues => {
    const day = valueOf(entry, equity);
    const current = entry && periods.get(broker)?.dayStart === entry.day.start ? periods.get(broker) : undefined;
    if (day === null) return { day, week: null, month: null };
    return { day, week: periodValue(current?.week, equity), month: periodValue(current?.month, equity) };
  };

  const valueOf = (entry: Entry | undefined, equity: number): number | null => {
    if (!entry || !isValidEquity(equity)) return null;
    if (entry.equity === null) return null;
    const moved = entry.operations === null || entry.startOperations === null ? 0 : entry.operations - entry.startOperations;
    return equity - entry.equity - moved;
  };

  const update = (broker: string, equity: number): PnlValues => {
    if (!isValidEquity(equity)) return { day: null, week: null, month: null };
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
    if (entry.phase === 'ready') void resolvePeriods(broker, entry);
    return valuesOf(broker, entry, equity);
  };

  const peek = (broker: string, equity: number): PnlValues => valuesOf(broker, entries.get(broker), equity);

  const refreshOperations = async (broker: string): Promise<void> => {
    const entry = entries.get(broker);
    if (entry?.phase !== 'ready' || entry.takenAt === null) return;
    try {
      entry.operations = await store.sumOperations(broker, windowFrom(entry.takenAt));
      for (const start of [periods.get(broker)?.week, periods.get(broker)?.month]) {
        if (start) start.operations = await store.sumOperations(broker, windowFrom(start.takenAt));
      }
    } catch (err) {
      logFailure(broker, err);
    }
  };

  return { update, peek, refreshOperations };
}

const prismaStore: DayPnlDb = {
  load: (broker, day) => db.accountDayStart.findUnique({ where: { broker_day: { broker, day } } }),
  insert: async (broker, day, start) => {
    await db.accountDayStart.createMany({ data: [{ broker, day, ...start }], skipDuplicates: true });
    return db.accountDayStart.findUniqueOrThrow({ where: { broker_day: { broker, day } } });
  },
  sumOperations: async (broker, from) => {
    const sum = await db.balanceOperation.aggregate({ where: { broker, time: { gte: from } }, _sum: { amount: true } });
    return sum._sum.amount ?? 0;
  },
  firstStart: (broker, from, to) => db.accountDayStart.findFirst({
    where: { broker, day: { gte: from, lte: to } }, orderBy: { day: 'asc' },
  }),
  hasStartBefore: async (broker, before) => (await db.accountDayStart.count({ where: { broker, day: { lt: before } } })) > 0,
  snapshotEquity: async (broker, day) =>
    (await db.balance.findFirst({ where: { broker, day }, select: { equity: true } }))?.equity ?? null,
};

export const dayPnl = createDayPnl(prismaStore);
