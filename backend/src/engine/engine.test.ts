import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  sendCommand: vi.fn(),
  master: { on: true },
  settings: { on: true, brokers: ['demo'], fromHour: 23, tpWithStrong: 0, tpWithNormal: 0, tpCounterNormal: 0, tpCounterStrong: 0, spreadSaving: true, riskPct: 0.5, pauseFrom: 1365, pauseTo: 120, spreadRatio: 2, spreadWindow: 10, pairs: ['EURUSD', 'GBPUSD'] },
  rows: [] as { id: number; state: string; reason?: string; ticket?: number | null }[],
  bid: 1.1000,
  ask: 1.1002,
}));

vi.mock('../bridge/send-command', () => ({ sendCommand: mocks.sendCommand }));
vi.mock('../config', () => ({ config: { brokers: [{ name: 'demo', bridgePath: '/bridge' }, { name: 'ftmo', bridgePath: '/b2' }] } }));
vi.mock('../store/accounts', () => ({ getAccount: () => ({ balance: 10_000, currency: 'USD' }) }));
vi.mock('../store/ticks', () => ({
  getBid: () => mocks.bid,
  getAsk: () => mocks.ask,
  getAllBids: () => new Map([['EURUSD', mocks.bid]]),
}));
vi.mock('../strategies/store', async () => {
  const { ACCOUNT_DEFAULTS } = await vi.importActual<typeof import('../strategies/account-settings')>('../strategies/account-settings');
  return { getAccountSettings: vi.fn(async (broker: string) => (mocks.settings.brokers.includes(broker) ? mocks.settings : ACCOUNT_DEFAULTS)) };
});
vi.mock('../db/client', () => ({
  db: {
    engineSettings: { upsert: vi.fn(async () => mocks.master) },
    engineEvent: { create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: 1, at: new Date(), ...data })) },
    engineEntry: {
      create: vi.fn(async ({ data }: { data: { broker: string; symbol: string; crossAt: Date } }) => {
        const key = `${data.broker}:${data.symbol}:${data.crossAt.getTime()}`;
        if (mocks.rows.some(r => (r as { key?: string }).key === key)) throw new Error('unique');
        const row = { id: mocks.rows.length + 1, state: 'pending', key };
        mocks.rows.push(row);
        return row;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: number }; data: Record<string, unknown> }) => {
        Object.assign(mocks.rows[where.id - 1], data);
      }),
      findMany: vi.fn(async () => mocks.rows.filter(r => r.state !== 'done')),
    },
  },
}));

import { evaluateEngineTicks, loadEngineEntries, onEngineSignals, isEngineManaged, resetEngineForTests, syncEnginePositions } from './engine';
import type { SignalRecord } from '../watchlist/watchlist-rules';
import type { D1State } from '../watchlist/d1-state';
import type { TickData } from '../bridge/pipe-reader';

const DAY = Date.UTC(2026, 11, 7);
const M5 = 300_000;
const OPEN = 3 * 3_600_000;   // 02:00 Madrid on the candles' clock

const signal = (minutes: number, over: Partial<SignalRecord> = {}): SignalRecord => {
  const at = new Date(DAY + OPEN + minutes * 60_000);
  return { direction: 'buy', crossAt: at, price: 1.1000, stop: 1.0990, stoppedAt: null, best: 1.1, bestAt: at, targetsAt: [], worst: 1.1, worstAt: at, mae: 1.1, maeAt: at, ...over };
};

const heard = (signals: SignalRecord[], symbol = 'EURUSD', broker = 'demo', d1State: D1State | null = null) => {
  const last = signals[signals.length - 1];
  return onEngineSignals({ broker, symbol, dayStart: DAY, m5Time: last.crossAt.getTime() + M5, signals, d1State });
};

const tick = (over: Partial<TickData>): TickData => ({ symbol: 'EURUSD', bid: 1.1, ask: 1.1002, d1_time: DAY, m5_time: DAY, ...over } as TickData);

const ok = (ticket: number) => ({ kind: 'result', result: { id: 'x', status: 'ok', ticket } });
const sent = (n: number) => mocks.sendCommand.mock.calls[n][2] as Record<string, unknown>;
const flush = () => new Promise(r => setTimeout(r, 0));

beforeEach(() => {
  resetEngineForTests();
  vi.clearAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  mocks.rows.length = 0;
  mocks.master.on = true;
  Object.assign(mocks.settings, { on: true, brokers: ['demo'], fromHour: 23, tpWithStrong: 0, tpWithNormal: 0, tpCounterNormal: 0, tpCounterStrong: 0, spreadSaving: true, riskPct: 0.5, pauseFrom: 1365, pauseTo: 120, spreadRatio: 2, spreadWindow: 10, pairs: ['EURUSD', 'GBPUSD'] });
  mocks.bid = 1.1000;
  mocks.ask = 1.1002;
  mocks.sendCommand.mockResolvedValue(ok(100));
});

describe('engine', () => {
  it('AC 1, 4, 12: opens a new signal with the engine magic, the stop and 0.5% risk', async () => {
    mocks.ask = 1.0999;
    await heard([signal(60)]);
    const cmd = sent(0);
    expect(cmd).toMatchObject({ action: 'buy', symbol: 'EURUSD', magic: 770077, tp: 0 });
    expect(cmd.sl).toBeCloseTo(1.0990);
    expect(cmd.lots).toBe(0.5);   // 50 USD over 10 pips of EURUSD
    expect(mocks.rows[0]).toMatchObject({ state: 'open', ticket: 100 });
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('[ENGINE] demo EURUSD'));
  });

  it('AC 1: nothing before the From hour, for another broker, off, or for a stale signal', async () => {
    mocks.settings.fromHour = 8;
    await heard([signal(60)]);
    mocks.settings.fromHour = 23;
    await heard([signal(60)], 'EURUSD', 'ftmo');
    mocks.settings.on = false;
    await heard([signal(120)]);
    mocks.settings.on = true;
    const old = signal(180);
    await onEngineSignals({ broker: 'demo', symbol: 'EURUSD', dayStart: DAY, m5Time: old.crossAt.getTime() + 4 * M5, signals: [old], d1State: null });
    expect(mocks.sendCommand).not.toHaveBeenCalled();
  });

  it('AC 2: a buy limit at the signal price when the ASK is above it; at market with spread saving off', async () => {
    await heard([signal(60)]);
    expect(sent(0)).toMatchObject({ action: 'buylimit' });
    expect(sent(0).price).toBeCloseTo(1.1000);
    mocks.settings.spreadSaving = false;
    await heard([signal(60)], 'GBPUSD');
    expect(sent(1)).toMatchObject({ action: 'buy' });
  });

  it('AC 5: the take profit T risks away', async () => {
    mocks.settings.tpWithNormal = 2;
    mocks.ask = 1.0999;
    await heard([signal(60)]);
    expect(sent(0).tp).toBeCloseTo(1.1020);
  });

  it("spec 095: the TP of the signal's case against the D1 trend", async () => {
    Object.assign(mocks.settings, { tpWithStrong: 3, tpWithNormal: 2, tpCounterNormal: 1, tpCounterStrong: 0 });
    mocks.ask = 1.0999;
    await heard([signal(60)], 'EURUSD', 'demo', 'strong_bull');
    expect(sent(0).tp).toBeCloseTo(1.1030);
    await heard([signal(60)], 'GBPUSD', 'demo', 'bear');
    expect(sent(1).tp).toBeCloseTo(1.1010);
  });

  it('AC 3, 6: the next signal cancels the limit and opens the new one', async () => {
    await heard([signal(60)]);
    mocks.sendCommand.mockResolvedValueOnce(ok(100)).mockResolvedValueOnce(ok(101));
    await heard([signal(60), signal(90, { direction: 'sell', price: 1.1010, stop: 1.1020 })]);
    expect(sent(1)).toMatchObject({ action: 'close', ticket: 100 });
    expect(sent(2)).toMatchObject({ action: 'selllimit' });
    expect(mocks.rows[0]).toMatchObject({ state: 'done', reason: 'next signal' });
  });

  it('AC 3: a limit is cancelled once the BID touches the stop', async () => {
    await heard([signal(60)]);
    evaluateEngineTicks('demo', [tick({ bid: 1.0991 })]);
    expect(mocks.sendCommand).toHaveBeenCalledTimes(1);
    evaluateEngineTicks('demo', [tick({ bid: 1.0990 })]);
    await flush();
    expect(sent(1)).toMatchObject({ action: 'close', ticket: 100 });
    expect(mocks.rows[0]).toMatchObject({ state: 'done', reason: 'stop touched' });
  });

  it('AC 7: the day change closes every entry', async () => {
    mocks.ask = 1.0999;
    evaluateEngineTicks('demo', [tick({})]);
    await heard([signal(60)]);
    evaluateEngineTicks('demo', [tick({ d1_time: DAY + 86_400_000 })]);
    await flush();
    expect(sent(1)).toMatchObject({ action: 'close', ticket: 100 });
    expect(mocks.rows[0]).toMatchObject({ state: 'done', reason: 'day end' });
  });

  it('spec 086: a pair turned off is skipped, and its open trade still closes at the next signal', async () => {
    mocks.ask = 1.0999;
    await heard([signal(60)]);
    mocks.settings.pairs = ['GBPUSD'];
    await heard([signal(60), signal(90)]);
    expect(mocks.sendCommand).toHaveBeenCalledTimes(2);
    expect(sent(1)).toMatchObject({ action: 'close' });
    await heard([signal(60)], 'GBPUSD');
    expect(mocks.sendCommand).toHaveBeenCalledTimes(3);
  });

  it('spec 094: a broker symbol with a suffix trades when its cross is in the variant', async () => {
    mocks.ask = 1.0999;
    await heard([signal(60)], 'EURUSD.r');
    expect(sent(0)).toMatchObject({ action: 'buy', symbol: 'EURUSD.r' });
  });

  it('AC 8: off still closes the open trade at the next signal', async () => {
    mocks.ask = 1.0999;
    await heard([signal(60)]);
    mocks.settings.on = false;
    await heard([signal(60), signal(90)]);
    expect(mocks.sendCommand).toHaveBeenCalledTimes(2);
    expect(sent(1)).toMatchObject({ action: 'close' });
  });

  it('spec 082: the master switch off stops every account; an account off stops only itself', async () => {
    mocks.ask = 1.0999;
    mocks.master.on = false;
    await heard([signal(60)]);
    expect(mocks.sendCommand).not.toHaveBeenCalled();
    mocks.master.on = true;
    await heard([signal(60)], 'EURUSD', 'ftmo');
    expect(mocks.sendCommand).not.toHaveBeenCalled();
    await heard([signal(60)]);
    expect(mocks.sendCommand).toHaveBeenCalledTimes(1);
  });

  it('AC 9: a stop moved by hand lets the trade go; a fill moves it to open; a gone trade ends', async () => {
    await heard([signal(60)]);
    syncEnginePositions('demo', [{ ticket: 100, symbol: 'EURUSD', type: 0, sl: 1.0990, tp: 0 }], 0);
    expect(mocks.rows[0].state).toBe('open');
    expect(isEngineManaged('demo', 100)).toBe(true);
    expect(isEngineManaged('ftmo', 100)).toBe(false);
    syncEnginePositions('demo', [{ ticket: 100, symbol: 'EURUSD', type: 0, sl: 1.0995, tp: 0 }], 0);
    expect(isEngineManaged('demo', 100)).toBe(false);
    await flush();
    expect(mocks.rows[0]).toMatchObject({ state: 'done', reason: 'manual' });

    mocks.ask = 1.0999;
    mocks.sendCommand.mockResolvedValueOnce(ok(200));
    await heard([signal(60)], 'GBPUSD');
    syncEnginePositions('demo', [], 0);
    syncEnginePositions('demo', [], 10_000);
    await flush();
    expect(mocks.rows[1]).toMatchObject({ state: 'done', reason: 'closed by broker' });
  });

  it('AC 10: reloads the entries not done and keeps managing them', async () => {
    mocks.rows.push({ id: 1, state: 'open', ticket: 300, broker: 'demo', symbol: 'EURUSD', crossAt: new Date(DAY + OPEN + 3_600_000), direction: 'buy', stop: 1.099, kind: 'market' } as never);
    await loadEngineEntries();
    syncEnginePositions('demo', [{ ticket: 300, symbol: 'EURUSD', type: 0, sl: 1.0990, tp: 0 }], 0);
    await heard([signal(60), signal(90)]);
    expect(sent(0)).toMatchObject({ action: 'close', ticket: 300 });
  });

  it('AC 11: a rejected order is logged and skipped', async () => {
    mocks.sendCommand.mockResolvedValueOnce({ kind: 'result', result: { id: 'x', status: 'error', message: 'no money' } });
    await heard([signal(60)]);
    expect(mocks.rows[0].state).toBe('done');
    expect(mocks.rows[0].reason).toContain('rejected');
    await heard([signal(60)]);
    expect(mocks.sendCommand).toHaveBeenCalledTimes(1);
  });

  it('opens nothing from 22:45 to 02:00', async () => {
    mocks.ask = 1.0999;
    await heard([signal(-60)]);
    await heard([signal(20 * 60 + 50)]);
    expect(mocks.sendCommand).not.toHaveBeenCalled();
  });

  it('closes every entry at 22:45', async () => {
    mocks.ask = 1.0999;
    await heard([signal(60)]);
    evaluateEngineTicks('demo', [tick({ m5_time: DAY + 23.5 * 3_600_000 })]);
    expect(mocks.sendCommand).toHaveBeenCalledTimes(1);
    evaluateEngineTicks('demo', [tick({ m5_time: DAY + 23.75 * 3_600_000 })]);
    await flush();
    expect(mocks.rows[0]).toMatchObject({ state: 'done', reason: 'session end' });
  });

  it('skips a signal whose spread is over twice the 10-minute average', async () => {
    evaluateEngineTicks('demo', [tick({ bid: 1.1000, ask: 1.1001 })], 0);
    evaluateEngineTicks('demo', [tick({ bid: 1.1000, ask: 1.1001 })], 60_000);
    mocks.bid = 1.0995;
    mocks.ask = 1.0999;
    await heard([signal(60)]);
    expect(mocks.sendCommand).not.toHaveBeenCalled();
    mocks.ask = 1.0997;
    await heard([signal(60)], 'GBPUSD');
    expect(mocks.sendCommand).toHaveBeenCalledTimes(1);
  });

  it('spec 080: lets a wide spread through with the filter off', async () => {
    mocks.settings.spreadRatio = 0;
    evaluateEngineTicks('demo', [tick({ bid: 1.1000, ask: 1.1001 })], 0);
    mocks.bid = 1.0995;
    mocks.ask = 1.0999;
    await heard([signal(60)]);
    expect(mocks.sendCommand).toHaveBeenCalledTimes(1);
  });

  it('spec 080: averages only the chosen window', async () => {
    mocks.settings.spreadWindow = 5;
    evaluateEngineTicks('demo', [tick({ bid: 1.1000, ask: 1.1010 })], 0);
    evaluateEngineTicks('demo', [tick({ bid: 1.1000, ask: 1.1001 })], 6 * 60_000);
    mocks.bid = 1.0995;
    mocks.ask = 1.0999;
    await heard([signal(60)]);
    expect(mocks.sendCommand).not.toHaveBeenCalled();
  });

  it('spec 080: sizes with the chosen risk', async () => {
    mocks.ask = 1.0999;
    await heard([signal(60)]);
    mocks.settings.riskPct = 1;
    await heard([signal(60)], 'GBPUSD');
    expect(Number(sent(1).lots)).toBeGreaterThan(Number(sent(0).lots));
  });
});
