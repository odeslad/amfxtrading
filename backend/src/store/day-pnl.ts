import { db } from '../db/client';
import { tradingDayAt, tradingMonthAt, tradingWeekAt, type TradingDay } from '../services/trading-day';

// Spec 068: Day P&L = equity − equity at the start of the trading day − balance operations since.
// Operations are compared by their sum, not by their time: the EA's times come in broker time
// and its offset is not reliable without quotes.
// Spec 111: an account is a broker name and its account number; another number under the same
// name has its own starts. The first start an account ever stores stays open for 2 minutes:
// operations stored in that time (its opening deposit, read from history.json a few seconds
// after the pipe gave the equity) belong to the start, not to the period.

export interface DayStart {
  equity: number;
  takenAt: Date;
  operations: number;
}

export interface DayPnlDb {
  load(broker: string, number: number, day: Date): Promise<DayStart | null>;
  // Never overwrites; answers the stored row.
  insert(broker: string, number: number, day: Date, start: DayStart): Promise<DayStart>;
  sumOperations(broker: string, from: Date): Promise<number>;
  // Spec 069: the first stored start with day in [from, to], and whether any exists before from.
  firstStart(broker: string, number: number, from: Date, to: Date): Promise<(DayStart & { day: Date }) | null>;
  hasStartBefore(broker: string, number: number, before: Date): Promise<boolean>;
  // Equity of the daily balances snapshot of a UTC day, only if it is of that account number.
  snapshotEquity(broker: string, number: number, day: Date): Promise<number | null>;
  // Rewrites the operations of one stored start.
  settle(broker: string, number: number, day: Date, operations: number): Promise<void>;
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
  number: number;
  dayStart: number;
  week: PeriodStart | null;
  month: PeriodStart | null;
}


interface Entry {
  number: number;
  day: TradingDay;
  phase: 'load' | 'take' | 'ready';
  equity: number | null;
  takenAt: Date | null;
  startOperations: number | null;
  operations: number | null;
  // Until when operations are settled into the start; 0 when the start is not open.
  openUntil: number;
  // Grows with each settle, so a period read before it is not kept.
  settles: number;
  busy: boolean;
  retryAt: number;
}

const RETRY_MS = 5_000;
const OPERATIONS_WINDOW_MS = 48 * 3_600_000;
const FIRST_START_OPEN_MS = 120_000;

const windowFrom = (takenAt: Date): Date => new Date(takenAt.getTime() - OPERATIONS_WINDOW_MS);
const isValidEquity = (equity: number): boolean => Number.isFinite(equity) && equity > 0;
const isValidNumber = (number: number): boolean => Number.isInteger(number) && number > 0;
const NO_VALUES: PnlValues = { day: null, week: null, month: null };

export function createDayPnl(store: DayPnlDb, now: () => number = Date.now, log: (line: string) => void = console.log) {
  const entries = new Map<string, Entry>();
  const periods = new Map<string, Periods>();
  const resolving = new Map<string, number>();

  const logFailure = (broker: string, err: unknown): void =>
    log(`[DAYPNL] ${broker} failed: ${err instanceof Error ? err.message : String(err)}`);

  const newEntry = (number: number, day: TradingDay, phase: Entry['phase']): Entry => ({
    number, day, phase, equity: null, takenAt: null, startOperations: null, operations: null, openUntil: 0, settles: 0, busy: false, retryAt: 0,
  });

  const settleOpen = async (broker: string, entry: Entry): Promise<void> => {
    if (entry.openUntil === 0) return;
    if (now() > entry.openUntil) {
      entry.openUntil = 0;
      return;
    }
    const operations = entry.operations;
    if (operations === null || operations === entry.startOperations) return;
    await store.settle(broker, entry.number, entry.day.day, operations);
    entry.startOperations = operations;
    entry.settles += 1;
    periods.delete(broker);
    resolving.delete(broker);
    log(`[DAYPNL] ${broker} first start settled`);
  };

  const adopt = async (broker: string, entry: Entry, start: DayStart): Promise<void> => {
    const operations = await store.sumOperations(broker, windowFrom(start.takenAt));
    entry.equity = start.equity;
    entry.takenAt = start.takenAt;
    entry.startOperations = start.operations;
    entry.operations = operations;
    const openUntil = start.takenAt.getTime() + FIRST_START_OPEN_MS;
    const first = now() <= openUntil && !(await store.hasStartBefore(broker, entry.number, entry.day.day));
    entry.openUntil = first ? openUntil : 0;
    await settleOpen(broker, entry);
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
    const stored = await store.load(broker, entry.number, entry.day.day);
    if (stored) await adopt(broker, entry, stored);
    else entry.phase = 'take';
  });

  const save = (broker: string, entry: Entry, equity: number, takenAt: Date): Promise<void> => run(broker, entry, async () => {
    entry.startOperations ??= await store.sumOperations(broker, windowFrom(takenAt));
    const stored = await store.insert(broker, entry.number, entry.day.day, { equity, takenAt, operations: entry.startOperations });
    await adopt(broker, entry, stored);
    log(`[DAYPNL] ${broker} day started`);
  });

  // Spec 069: the first stored start of the period; before spec 068 existed, the snapshot of the day before.
  const resolvePeriod = async (broker: string, number: number, period: TradingDay, today: Date): Promise<PeriodStart | null> => {
    const first = await store.firstStart(broker, number, period.day, today);
    const late = !first || first.day.getTime() !== period.day.getTime();
    if (late && !(await store.hasStartBefore(broker, number, period.day))) {
      const equity = await store.snapshotEquity(broker, number, new Date(period.day.getTime() - 86_400_000));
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

  const isCurrent = (resolved: Periods | undefined, entry: Entry): boolean =>
    resolved?.number === entry.number && resolved.dayStart === entry.day.start;

  const resolvePeriods = async (broker: string, entry: Entry): Promise<void> => {
    const key = entry.day.start;
    if (isCurrent(periods.get(broker), entry) || (resolving.get(broker) ?? 0) > now()) return;
    resolving.set(broker, now() + RETRY_MS);
    const settles = entry.settles;
    try {
      const week = await resolvePeriod(broker, entry.number, tradingWeekAt(key), entry.day.day);
      const month = await resolvePeriod(broker, entry.number, tradingMonthAt(key), entry.day.day);
      // The account or its settled start may have changed while the period was being read.
      if (entries.get(broker) !== entry || entry.settles !== settles) {
        resolving.delete(broker);
        return;
      }
      periods.set(broker, { number: entry.number, dayStart: key, week, month });
      resolving.delete(broker);
    } catch (err) {
      logFailure(broker, err);
    }
  };

  const periodValue = (start: PeriodStart | null | undefined, equity: number): number | null =>
    start ? equity - start.equity - (start.operations - start.startOperations) : null;

  const valuesOf = (broker: string, entry: Entry | undefined, equity: number): PnlValues => {
    const day = valueOf(entry, equity);
    const current = entry && isCurrent(periods.get(broker), entry) ? periods.get(broker) : undefined;
    if (day === null) return NO_VALUES;
    return { day, week: periodValue(current?.week, equity), month: periodValue(current?.month, equity) };
  };

  const valueOf = (entry: Entry | undefined, equity: number): number | null => {
    if (!entry || !isValidEquity(equity)) return null;
    if (entry.equity === null) return null;
    const moved = entry.operations === null || entry.startOperations === null ? 0 : entry.operations - entry.startOperations;
    return equity - entry.equity - moved;
  };

  const update = (broker: string, number: number, equity: number): PnlValues => {
    if (!isValidNumber(number) || !isValidEquity(equity)) return NO_VALUES;
    const day = tradingDayAt(now());
    let entry = entries.get(broker);
    if (!entry || entry.number !== number) {
      // Another account under this broker name: its own starts are read again.
      entry = newEntry(number, day, 'load');
      entries.set(broker, entry);
      periods.delete(broker);
      resolving.delete(broker);
    } else if (entry.day.start !== day.start) {
      entry = newEntry(number, day, 'take');
      entries.set(broker, entry);
    }
    if (entry.phase === 'load') void load(broker, entry);
    if (entry.phase === 'take') {
      entry.equity ??= equity;
      entry.takenAt ??= new Date(now());
      void save(broker, entry, entry.equity, entry.takenAt);
    }
    if (entry.phase === 'ready') {
      if (entry.openUntil !== 0) void run(broker, entry, () => settleOpen(broker, entry));
      void resolvePeriods(broker, entry);
    }
    return valuesOf(broker, entry, equity);
  };

  const peek = (broker: string, number: number, equity: number): PnlValues => {
    const entry = entries.get(broker);
    return entry?.number === number ? valuesOf(broker, entry, equity) : NO_VALUES;
  };

  const refreshOperations = async (broker: string): Promise<void> => {
    const entry = entries.get(broker);
    if (entry?.phase !== 'ready' || entry.takenAt === null) return;
    try {
      entry.operations = await store.sumOperations(broker, windowFrom(entry.takenAt));
      await settleOpen(broker, entry);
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
  load: (broker, number, day) => db.accountDayStart.findUnique({ where: { broker_number_day: { broker, number, day } } }),
  insert: async (broker, number, day, start) => {
    await db.accountDayStart.createMany({ data: [{ broker, number, day, ...start }], skipDuplicates: true });
    return db.accountDayStart.findUniqueOrThrow({ where: { broker_number_day: { broker, number, day } } });
  },
  sumOperations: async (broker, from) => {
    const sum = await db.balanceOperation.aggregate({ where: { broker, time: { gte: from } }, _sum: { amount: true } });
    return sum._sum.amount ?? 0;
  },
  firstStart: (broker, number, from, to) => db.accountDayStart.findFirst({
    where: { broker, number, day: { gte: from, lte: to } }, orderBy: { day: 'asc' },
  }),
  hasStartBefore: async (broker, number, before) =>
    (await db.accountDayStart.count({ where: { broker, number, day: { lt: before } } })) > 0,
  snapshotEquity: async (broker, number, day) =>
    (await db.balance.findFirst({ where: { broker, number, day }, select: { equity: true } }))?.equity ?? null,
  settle: async (broker, number, day, operations) => {
    await db.accountDayStart.update({ where: { broker_number_day: { broker, number, day } }, data: { operations } });
  },
};

export const dayPnl = createDayPnl(prismaStore);
