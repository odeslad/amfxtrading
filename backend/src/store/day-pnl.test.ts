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
  const key = (broker: string, day: Date) => `${broker}|${iso(day)}`;
  const startsOf = (broker: string): [string, DayStart][] => Object.entries(rows)
    .filter(([k]) => k.startsWith(`${broker}|`))
    .map(([k, v]): [string, DayStart] => [k.split('|')[1], v])
    .sort(([a], [b]) => a.localeCompare(b));
  const store: DayPnlDb = {
    load: vi.fn(async (b: string, d: Date) => rows[key(b, d)] ?? null),
    insert: vi.fn(async (b: string, d: Date, s: DayStart) => (rows[key(b, d)] ??= s)),
    sumOperations: vi.fn(async () => operations),
    firstStart: vi.fn(async (b: string, from: Date, to: Date) => {
      const found = startsOf(b).find(([d]) => d >= iso(from) && d <= iso(to));
      return found ? { ...found[1], day: new Date(found[0]) } : null;
    }),
    hasStartBefore: vi.fn(async (b: string, before: Date) => startsOf(b).some(([d]) => d < iso(before))),
    snapshotEquity: vi.fn(async (b: string, d: Date) => snapshots[key(b, d)] ?? null),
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
    expect(t.pnl.update('ic', 1000).day).toBeNull();
    await flush();
    expect(t.pnl.update('ic', 1010).day).toBe(0);
    await flush();
    expect(t.rows['ic|2026-12-01']?.equity).toBe(1010);
    t.setClock(NEXT);
    expect(t.pnl.update('ic', 1020).day).toBe(0);
    await flush();
    expect(t.rows['ic|2026-12-02']?.equity).toBe(1020);
    expect(t.pnl.update('ic', 1015).day).toBe(-5);
  });

  it('keeps the stored start after a restart', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    t.pnl.update('ic', 990);
    await flush();
    expect(t.pnl.update('ic', 990).day).toBe(-10);
    expect(t.store.insert).not.toHaveBeenCalled();
  });

  it('takes the first reading when the broker was offline at the start', async () => {
    const t = setup({ 'ic|2026-11-30': row(900) });
    t.pnl.update('ic', 1000);
    await flush();
    expect(t.pnl.update('ic', 1002).day).toBe(0);
    await flush();
    expect(t.pnl.update('ic', 1005).day).toBe(3);
  });

  it('starts again at the rollover without a gap', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    t.pnl.update('ic', 1100);
    await flush();
    t.setClock(NEXT - 1);
    expect(t.pnl.update('ic', 1100).day).toBe(100);
    t.setClock(NEXT);
    expect(t.pnl.update('ic', 1100).day).toBe(0);
  });

  it('discounts deposits and withdrawals made after the start', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000, 50) });
    t.setOperations(50);
    t.pnl.update('ic', 1000);
    await flush();
    expect(t.pnl.update('ic', 1000).day).toBe(0);
    t.setOperations(550);
    await t.pnl.refreshOperations('ic');
    expect(t.pnl.update('ic', 1510).day).toBe(10);
    t.setOperations(-50);
    await t.pnl.refreshOperations('ic');
    expect(t.pnl.update('ic', 910).day).toBe(10);
  });

  it('does not take an invalid equity as the start', async () => {
    const t = setup({ 'ic|2026-11-30': row(900) });
    t.pnl.update('ic', 1000);
    await flush();
    expect(t.pnl.update('ic', 0).day).toBeNull();
    expect(t.pnl.update('ic', NaN).day).toBeNull();
    expect(t.pnl.update('ic', 1001).day).toBe(0);
  });

  it('retries a failed insert with the equity already taken', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    t.pnl.update('ic', 1000);
    await flush();
    t.setClock(NEXT);
    vi.mocked(t.store.insert).mockRejectedValueOnce(new Error('down'));
    t.pnl.update('ic', 1100);
    await flush();
    expect(t.pnl.update('ic', 1110).day).toBe(10);
    t.setClock(NEXT + 6_000);
    t.pnl.update('ic', 1120);
    await flush();
    expect(t.rows['ic|2026-12-02']?.equity).toBe(1100);
  });

  it('retries a failed load and never overwrites a stored start', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    vi.mocked(t.store.load).mockRejectedValueOnce(new Error('down'));
    t.pnl.update('ic', 1010);
    await flush();
    expect(t.pnl.update('ic', 1010).day).toBeNull();
    t.setClock(NOON + 6_000);
    t.pnl.update('ic', 1010);
    await flush();
    expect(t.pnl.update('ic', 1010).day).toBe(10);
    expect(t.store.insert).not.toHaveBeenCalled();
  });

  it('peek never starts a day', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    expect(t.pnl.peek('ic', 1000).day).toBeNull();
    t.pnl.update('ic', 1000);
    await flush();
    t.setClock(NEXT);
    expect(t.pnl.peek('ic', 1030).day).toBe(30);
    expect(t.store.insert).not.toHaveBeenCalled();
  });

  it('keeps brokers apart', async () => {
    const t = setup({ 'a|2026-12-01': row(1000), 'b|2026-12-01': row(500) });
    t.pnl.update('a', 1000);
    t.pnl.update('b', 500);
    await flush();
    expect(t.pnl.update('a', 1001).day).toBe(1);
    expect(t.pnl.update('b', 498).day).toBe(-2);
  });
});

describe('week and month pnl', () => {
  const ready = async (t: ReturnType<typeof setup>, equity: number) => {
    t.pnl.update('ic', equity);
    await flush();
    t.pnl.update('ic', equity);
    await flush();
    return t.pnl.update('ic', equity);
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
    expect(t.pnl.update('ic', 1150)).toEqual({ day: 50, week: 150, month: 50 });
  });

  it('gives no week or month without a live day', () => {
    const t = setup({ 'ic|2026-11-30': row(900) });
    expect(t.pnl.peek('ic', 1000)).toEqual({ day: null, week: null, month: null });
  });
});
