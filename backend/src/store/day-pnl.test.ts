import { describe, it, expect, vi } from 'vitest';

vi.mock('../db/client', () => ({ db: {} }));

import { createDayPnl, type DayPnlDb, type DayStart } from './day-pnl';

const flush = () => new Promise(resolve => setTimeout(resolve, 0));
const NOON = Date.parse('2026-12-01T12:00:00Z');
const NEXT = Date.parse('2026-12-01T22:00:00Z');

function setup(rows: Record<string, DayStart> = {}, snapshots: Record<string, number> = {}) {
  let clock = NOON;
  let operations = 0;
  const iso = (day: Date) => day.toISOString().slice(0, 10);
  // Account number 1 is written 'ic|day'; any other, 'ic#2|day'.
  const account = (broker: string, number: number) => (number === 1 ? broker : `${broker}#${number}`);
  const key = (broker: string, number: number, day: Date) => `${account(broker, number)}|${iso(day)}`;
  const startsOf = (broker: string, number: number): [string, DayStart][] => Object.entries(rows)
    .filter(([k]) => k.startsWith(`${account(broker, number)}|`))
    .map(([k, v]): [string, DayStart] => [k.split('|')[1], v])
    .sort(([a], [b]) => a.localeCompare(b));
  const store: DayPnlDb = {
    load: vi.fn(async (b: string, n: number, d: Date) => rows[key(b, n, d)] ?? null),
    insert: vi.fn(async (b: string, n: number, d: Date, s: DayStart) => (rows[key(b, n, d)] ??= s)),
    sumOperations: vi.fn(async () => operations),
    firstStart: vi.fn(async (b: string, n: number, from: Date, to: Date) => {
      const found = startsOf(b, n).find(([d]) => d >= iso(from) && d <= iso(to));
      return found ? { ...found[1], day: new Date(found[0]) } : null;
    }),
    hasStartBefore: vi.fn(async (b: string, n: number, before: Date) => startsOf(b, n).some(([d]) => d < iso(before))),
    snapshotEquity: vi.fn(async (b: string, n: number, d: Date) => snapshots[key(b, n, d)] ?? null),
    settle: vi.fn(async (b: string, n: number, d: Date, v: number) => {
      rows[key(b, n, d)] = { ...rows[key(b, n, d)], operations: v };
    }),
  };
  return {
    rows, store,
    pnl: createDayPnl(store, () => clock, () => {}),
    setClock: (ms: number) => { clock = ms; },
    setOperations: (v: number) => { operations = v; },
  };
}

const row = (equity: number, operations = 0): DayStart => ({ equity, takenAt: new Date(NOON - 3_600_000), operations });

describe('day pnl', () => {
  it('starts at the first reading when the broker has no start yet', async () => {
    const t = setup();
    expect(t.pnl.update('ic', 1, 1000).day).toBeNull();
    await flush();
    expect(t.pnl.update('ic', 1, 1010).day).toBe(0);
    await flush();
    expect(t.rows['ic|2026-12-01']?.equity).toBe(1010);
    t.setClock(NEXT);
    expect(t.pnl.update('ic', 1, 1020).day).toBe(0);
    await flush();
    expect(t.rows['ic|2026-12-02']?.equity).toBe(1020);
    expect(t.pnl.update('ic', 1, 1015).day).toBe(-5);
  });

  it('keeps the stored start after a restart', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    t.pnl.update('ic', 1, 990);
    await flush();
    expect(t.pnl.update('ic', 1, 990).day).toBe(-10);
    expect(t.store.insert).not.toHaveBeenCalled();
  });

  it('takes the first reading when the broker was offline at the start', async () => {
    const t = setup({ 'ic|2026-11-30': row(900) });
    t.pnl.update('ic', 1, 1000);
    await flush();
    expect(t.pnl.update('ic', 1, 1002).day).toBe(0);
    await flush();
    expect(t.pnl.update('ic', 1, 1005).day).toBe(3);
  });

  it('starts again at the rollover without a gap', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    t.pnl.update('ic', 1, 1100);
    await flush();
    t.setClock(NEXT - 1);
    expect(t.pnl.update('ic', 1, 1100).day).toBe(100);
    t.setClock(NEXT);
    expect(t.pnl.update('ic', 1, 1100).day).toBe(0);
  });

  it('discounts deposits and withdrawals made after the start', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000, 50) });
    t.setOperations(50);
    t.pnl.update('ic', 1, 1000);
    await flush();
    expect(t.pnl.update('ic', 1, 1000).day).toBe(0);
    t.setOperations(550);
    await t.pnl.refreshOperations('ic');
    expect(t.pnl.update('ic', 1, 1510).day).toBe(10);
    t.setOperations(-50);
    await t.pnl.refreshOperations('ic');
    expect(t.pnl.update('ic', 1, 910).day).toBe(10);
  });

  it('does not take an invalid equity as the start', async () => {
    const t = setup({ 'ic|2026-11-30': row(900) });
    t.pnl.update('ic', 1, 1000);
    await flush();
    expect(t.pnl.update('ic', 1, 0).day).toBeNull();
    expect(t.pnl.update('ic', 1, NaN).day).toBeNull();
    expect(t.pnl.update('ic', 1, 1001).day).toBe(0);
  });

  it('retries a failed insert with the equity already taken', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    t.pnl.update('ic', 1, 1000);
    await flush();
    t.setClock(NEXT);
    vi.mocked(t.store.insert).mockRejectedValueOnce(new Error('down'));
    t.pnl.update('ic', 1, 1100);
    await flush();
    expect(t.pnl.update('ic', 1, 1110).day).toBe(10);
    t.setClock(NEXT + 6_000);
    t.pnl.update('ic', 1, 1120);
    await flush();
    expect(t.rows['ic|2026-12-02']?.equity).toBe(1100);
  });

  it('retries a failed load and never overwrites a stored start', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    vi.mocked(t.store.load).mockRejectedValueOnce(new Error('down'));
    t.pnl.update('ic', 1, 1010);
    await flush();
    expect(t.pnl.update('ic', 1, 1010).day).toBeNull();
    t.setClock(NOON + 6_000);
    t.pnl.update('ic', 1, 1010);
    await flush();
    expect(t.pnl.update('ic', 1, 1010).day).toBe(10);
    expect(t.store.insert).not.toHaveBeenCalled();
  });

  it('peek never starts a day', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    expect(t.pnl.peek('ic', 1, 1000).day).toBeNull();
    t.pnl.update('ic', 1, 1000);
    await flush();
    t.setClock(NEXT);
    expect(t.pnl.peek('ic', 1, 1030).day).toBe(30);
    expect(t.store.insert).not.toHaveBeenCalled();
  });

  it('keeps brokers apart', async () => {
    const t = setup({ 'a|2026-12-01': row(1000), 'b|2026-12-01': row(500) });
    t.pnl.update('a', 1, 1000);
    t.pnl.update('b', 1, 500);
    await flush();
    expect(t.pnl.update('a', 1, 1001).day).toBe(1);
    expect(t.pnl.update('b', 1, 498).day).toBe(-2);
  });
});

describe('week and month pnl', () => {
  const ready = async (t: ReturnType<typeof setup>, equity: number) => {
    t.pnl.update('ic', 1, equity);
    await flush();
    t.pnl.update('ic', 1, equity);
    await flush();
    return t.pnl.update('ic', 1, equity);
  };

  it('starts the week on Monday and the month on day 1', async () => {
    const t = setup({ 'ic|2026-11-30': row(900), 'ic|2026-12-01': row(1000) });
    expect(await ready(t, 1050)).toEqual({ day: 50, week: 150, month: 50 });
  });

  it('takes the snapshot of the day before when spec 068 did not exist yet', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) }, { 'ic|2026-11-29': 800, 'ic|2026-11-30': 950 });
    expect(await ready(t, 1050)).toEqual({ day: 50, week: 250, month: 50 });
  });

  it('counts from a late start when earlier starts exist', async () => {
    const t = setup({ 'ic|2026-11-20': row(700), 'ic|2026-12-01': row(1000) }, { 'ic|2026-11-29': 800 });
    expect(await ready(t, 1050)).toEqual({ day: 50, week: 50, month: 50 });
  });

  it('discounts the operations of each period', async () => {
    const t = setup({ 'ic|2026-11-30': row(900), 'ic|2026-12-01': row(1000) });
    await ready(t, 1000);
    t.setOperations(100);
    await t.pnl.refreshOperations('ic');
    expect(t.pnl.update('ic', 1, 1150)).toEqual({ day: 50, week: 150, month: 50 });
  });

  it('gives no week or month without a live day', () => {
    const t = setup({ 'ic|2026-11-30': row(900) });
    expect(t.pnl.peek('ic', 1, 1000)).toEqual({ day: null, week: null, month: null });
  });
});

describe('account number (spec 111)', () => {
  // Load, take, save and the periods each need a reading and a turn of the loop.
  const ready = async (t: ReturnType<typeof setup>, number: number, equity: number) => {
    for (let reading = 0; reading < 4; reading++) {
      t.pnl.update('ic', number, equity);
      await flush();
    }
    return t.pnl.update('ic', number, equity);
  };

  it('starts day, week and month at 0 when the broker reports another number', async () => {
    const t = setup({ 'ic|2026-11-30': row(900), 'ic|2026-12-01': row(1000) }, { 'ic|2026-11-29': 800 });
    expect(await ready(t, 1, 1050)).toEqual({ day: 50, week: 150, month: 50 });
    expect(await ready(t, 2, 5000)).toEqual({ day: 0, week: 0, month: 0 });
    expect(t.rows['ic#2|2026-12-01']?.equity).toBe(5000);
    expect(t.pnl.update('ic', 2, 5020)).toEqual({ day: 20, week: 20, month: 20 });
  });

  it('continues from its own starts when the broker goes back to an earlier number', async () => {
    const t = setup({ 'ic|2026-11-30': row(900), 'ic|2026-12-01': row(1000) });
    await ready(t, 2, 5000);
    expect(await ready(t, 1, 1050)).toEqual({ day: 50, week: 150, month: 50 });
    expect(t.rows['ic|2026-12-01']?.equity).toBe(1000);
  });

  it('ignores the snapshot of another number', async () => {
    const t = setup({}, { 'ic|2026-11-29': 800, 'ic|2026-11-30': 950 });
    expect(await ready(t, 2, 5000)).toEqual({ day: 0, week: 0, month: 0 });
  });

  it('takes the snapshot of its own number', async () => {
    const t = setup({}, { 'ic#2|2026-11-29': 4800, 'ic#2|2026-11-30': 4950 });
    expect(await ready(t, 2, 5000)).toEqual({ day: 0, week: 200, month: 0 });
  });

  it('gives no figures for an invalid number and stores nothing', async () => {
    const t = setup();
    for (const number of [0, -3, 1.5, NaN]) expect(t.pnl.update('ic', number, 1000)).toEqual({ day: null, week: null, month: null });
    await flush();
    expect(t.store.load).not.toHaveBeenCalled();
    expect(t.store.insert).not.toHaveBeenCalled();
  });

  it('peek gives nothing for a number other than the live one', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    await ready(t, 1, 1000);
    expect(t.pnl.peek('ic', 1, 1030).day).toBe(30);
    expect(t.pnl.peek('ic', 2, 1030)).toEqual({ day: null, week: null, month: null });
  });
});

describe('first start of an account (spec 111)', () => {
  const ZERO = { day: 0, week: 0, month: 0 };
  const readings = async (t: ReturnType<typeof setup>, equity: number) => {
    for (let reading = 0; reading < 4; reading++) {
      t.pnl.update('ic', 1, equity);
      await flush();
    }
    return t.pnl.update('ic', 1, equity);
  };

  it('settles an opening deposit read after the start', async () => {
    const t = setup();
    expect(await readings(t, 100_000)).toEqual(ZERO);
    t.setClock(NOON + 30_000);
    t.setOperations(100_000);
    await t.pnl.refreshOperations('ic');
    expect(await readings(t, 100_000)).toEqual(ZERO);
    expect(t.rows['ic|2026-12-01']?.operations).toBe(100_000);
    expect(await readings(t, 100_250)).toEqual({ day: 250, week: 250, month: 250 });
  });

  it('needs nothing when the opening deposit was read before the start', async () => {
    const t = setup();
    t.setOperations(100_000);
    expect(await readings(t, 100_000)).toEqual(ZERO);
    await t.pnl.refreshOperations('ic');
    expect(t.pnl.update('ic', 1, 100_000)).toEqual(ZERO);
    expect(t.store.settle).not.toHaveBeenCalled();
  });

  it('settles after a restart inside the 2 minutes', async () => {
    const t = setup({ 'ic|2026-12-01': { equity: 100_000, takenAt: new Date(NOON - 60_000), operations: 0 } });
    t.setOperations(100_000);
    expect(await readings(t, 100_000)).toEqual(ZERO);
    expect(t.rows['ic|2026-12-01']?.operations).toBe(100_000);
  });

  it('retries a failed settle on the next reading', async () => {
    const t = setup();
    await readings(t, 100_000);
    vi.mocked(t.store.settle).mockRejectedValueOnce(new Error('down'));
    t.setOperations(100_000);
    await t.pnl.refreshOperations('ic');
    expect(t.pnl.update('ic', 1, 100_000).day).toBe(-100_000);
    t.setClock(NOON + 6_000);
    expect(await readings(t, 100_000)).toEqual(ZERO);
  });

  it('counts a deposit made after the 2 minutes', async () => {
    const t = setup();
    await readings(t, 100_000);
    t.setClock(NOON + 121_000);
    t.setOperations(500);
    await t.pnl.refreshOperations('ic');
    expect(await readings(t, 100_510)).toEqual({ day: 10, week: 10, month: 10 });
    expect(t.store.settle).not.toHaveBeenCalled();
    expect(t.rows['ic|2026-12-01']?.operations).toBe(0);
  });

  it('does not open the start of an account that already has one', async () => {
    const t = setup({ 'ic|2026-11-30': row(900) });
    await readings(t, 1000);
    t.setOperations(500);
    await t.pnl.refreshOperations('ic');
    expect(t.pnl.update('ic', 1, 1510).day).toBe(10);
    expect(t.store.settle).not.toHaveBeenCalled();
  });
});
