import { describe, it, expect, vi } from 'vitest';

vi.mock('../db/client', () => ({ db: {} }));

import { createDayPnl, type DayPnlDb, type DayStart } from './day-pnl';

const flush = () => new Promise(resolve => setTimeout(resolve, 0));
const NOON = Date.parse('2026-12-01T12:00:00Z');
const NEXT = Date.parse('2026-12-01T22:00:00Z');

function setup(rows: Record<string, DayStart> = {}) {
  let clock = NOON;
  let operations = 0;
  const key = (broker: string, day: Date) => `${broker}|${day.toISOString().slice(0, 10)}`;
  const store: DayPnlDb = {
    load: vi.fn(async (b: string, d: Date) => rows[key(b, d)] ?? null),
    hasAny: vi.fn(async (b: string) => Object.keys(rows).some(k => k.startsWith(`${b}|`))),
    insert: vi.fn(async (b: string, d: Date, s: DayStart) => (rows[key(b, d)] ??= s)),
    sumOperations: vi.fn(async () => operations),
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
  it('waits for the next day when the broker has no start yet', async () => {
    const t = setup();
    expect(t.pnl.update('ic', 1000)).toBeNull();
    await flush();
    expect(t.pnl.update('ic', 1010)).toBe('not-started');
    t.setClock(NEXT);
    expect(t.pnl.update('ic', 1020)).toBe(0);
    await flush();
    expect(t.rows['ic|2026-12-02']?.equity).toBe(1020);
    expect(t.pnl.update('ic', 1015)).toBe(-5);
  });

  it('keeps the stored start after a restart', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    t.pnl.update('ic', 990);
    await flush();
    expect(t.pnl.update('ic', 990)).toBe(-10);
    expect(t.store.insert).not.toHaveBeenCalled();
  });

  it('takes the first reading when the broker was offline at the start', async () => {
    const t = setup({ 'ic|2026-11-30': row(900) });
    t.pnl.update('ic', 1000);
    await flush();
    expect(t.pnl.update('ic', 1002)).toBe(0);
    await flush();
    expect(t.pnl.update('ic', 1005)).toBe(3);
  });

  it('starts again at the rollover without a gap', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    t.pnl.update('ic', 1100);
    await flush();
    t.setClock(NEXT - 1);
    expect(t.pnl.update('ic', 1100)).toBe(100);
    t.setClock(NEXT);
    expect(t.pnl.update('ic', 1100)).toBe(0);
  });

  it('discounts deposits and withdrawals made after the start', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000, 50) });
    t.setOperations(50);
    t.pnl.update('ic', 1000);
    await flush();
    expect(t.pnl.update('ic', 1000)).toBe(0);
    t.setOperations(550);
    await t.pnl.refreshOperations('ic');
    expect(t.pnl.update('ic', 1510)).toBe(10);
    t.setOperations(-50);
    await t.pnl.refreshOperations('ic');
    expect(t.pnl.update('ic', 910)).toBe(10);
  });

  it('does not take an invalid equity as the start', async () => {
    const t = setup({ 'ic|2026-11-30': row(900) });
    t.pnl.update('ic', 1000);
    await flush();
    expect(t.pnl.update('ic', 0)).toBeNull();
    expect(t.pnl.update('ic', NaN)).toBeNull();
    expect(t.pnl.update('ic', 1001)).toBe(0);
  });

  it('retries a failed insert with the equity already taken', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    t.pnl.update('ic', 1000);
    await flush();
    t.setClock(NEXT);
    vi.mocked(t.store.insert).mockRejectedValueOnce(new Error('down'));
    t.pnl.update('ic', 1100);
    await flush();
    expect(t.pnl.update('ic', 1110)).toBe(10);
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
    expect(t.pnl.update('ic', 1010)).toBeNull();
    t.setClock(NOON + 6_000);
    t.pnl.update('ic', 1010);
    await flush();
    expect(t.pnl.update('ic', 1010)).toBe(10);
    expect(t.store.insert).not.toHaveBeenCalled();
  });

  it('peek never starts a day', async () => {
    const t = setup({ 'ic|2026-12-01': row(1000) });
    expect(t.pnl.peek('ic', 1000)).toBeNull();
    t.pnl.update('ic', 1000);
    await flush();
    t.setClock(NEXT);
    expect(t.pnl.peek('ic', 1030)).toBe(30);
    expect(t.store.insert).not.toHaveBeenCalled();
  });

  it('keeps brokers apart', async () => {
    const t = setup({ 'a|2026-12-01': row(1000), 'b|2026-12-01': row(500) });
    t.pnl.update('a', 1000);
    t.pnl.update('b', 500);
    await flush();
    expect(t.pnl.update('a', 1001)).toBe(1);
    expect(t.pnl.update('b', 498)).toBe(-2);
  });
});
