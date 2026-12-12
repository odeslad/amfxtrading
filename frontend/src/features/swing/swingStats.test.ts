import { describe, expect, it } from 'vitest';
import { exitShares, swingDayTotals, swingPairTotals } from './swingStats';

const trade = (symbol: string, exitAt: string | null, exitReason: 'stop' | 'tp' | 'ema' | null, r: number | null, broker = 'darwinex') =>
  ({ broker, symbol, exitAt, exitReason, r });

const TRADES = [
  trade('EURUSD', '2026-12-08T16:00:00.000Z', 'stop', -1),
  trade('GBPUSD', '2026-12-08T11:00:00.000Z', 'tp', 2),
  trade('EURUSD', '2026-12-09T04:00:00.000Z', 'ema', 0.35),
  trade('EURUSD', '2026-12-04T18:00:00.000Z', 'stop', -1, 'demo'),
  trade('USDJPY', null, null, 1.62),
];

describe('swing stats (spec 100)', () => {
  it('gives the exit shares in whole percent, open trades left out', () => {
    expect(exitShares(TRADES)).toEqual({ stop: 50, ema: 25, tp: 25 });
    expect(exitShares([trade('EURUSD', '2026-12-08T16:00:00.000Z', 'stop', -1), trade('GBPUSD', '2026-12-08T11:00:00.000Z', 'stop', -1), trade('AUDUSD', '2026-12-08T11:00:00.000Z', 'ema', 0.2)]))
      .toEqual({ stop: 67, ema: 33, tp: 0 });
  });

  it('has no exit shares without closed trades', () => {
    expect(exitShares([])).toBeNull();
    expect(exitShares([trade('USDJPY', null, null, 1.62)])).toBeNull();
  });

  it('counts each trade on the day it closed, oldest day first', () => {
    expect(swingDayTotals(TRADES)).toEqual([
      { day: '2026-12-04', r: -1 },
      { day: '2026-12-08', r: 1 },
      { day: '2026-12-09', r: 0.35 },
    ]);
  });

  it('adds the closed trades per broker and pair, best first', () => {
    expect(swingPairTotals(TRADES)).toEqual([
      { broker: 'darwinex', symbol: 'GBPUSD', r: 2 },
      { broker: 'darwinex', symbol: 'EURUSD', r: -0.65 },
      { broker: 'demo', symbol: 'EURUSD', r: -1 },
    ]);
  });
});
