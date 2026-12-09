import { describe, expect, it } from 'vitest';
import { engineFigures, type EngineStatsTrade } from './engineStatsMath';

const trade = (over: Partial<EngineStatsTrade>): EngineStatsTrade => ({
  day: '2026-12-07', broker: 'demo', symbol: 'EURUSD', direction: 'buy', crossAt: '2026-12-07T04:00:00Z', ticket: 1,
  r: 1, money: 50, listR: 1.2, listMfeR: 2.5, ...over,
});

describe('engineFigures', () => {
  const data = {
    days: ['2026-12-07', '2026-12-08', '2026-12-09'],
    trades: [
      trade({ r: 1.8, money: 90, listR: -1, listMfeR: 2.4 }),
      trade({ ticket: 2, symbol: 'GBPUSD', r: -1.1, money: -55, listR: -1, listMfeR: 0.3 }),
      trade({ ticket: 3, day: '2026-12-08', broker: 'ftmo', r: 0.5, money: 20, listR: 0.6, listMfeR: 0.9 }),
    ],
  };

  it('adds the engine R per day, counting days without trades', () => {
    const f = engineFigures(data, { tpWithStrong: 0, tpWithNormal: 2, tpCounterNormal: 0, tpCounterStrong: 0 });
    expect(f.days).toEqual([{ day: '2026-12-07', r: 0.7 }, { day: '2026-12-08', r: 0.5 }, { day: '2026-12-09', r: 0 }]);
    expect(f.engine).toMatchObject({ total: 1.2, trades: 3, winRate: 67, avgPerTrade: 0.4, positive: 2, negative: 0 });
  });

  it('applies each account Target to the list R', () => {
    const f = engineFigures(data, { tpWithStrong: 0, tpWithNormal: 2, tpCounterNormal: 0, tpCounterStrong: 0 });
    expect(f.listDays.get('2026-12-07')).toBe(1);
    expect(f.listDays.get('2026-12-08')).toBe(0.6);
    expect(f.list.total).toBe(1.6);
  });

  it('sums money per account and R per pair', () => {
    const f = engineFigures(data, { tpWithStrong: 0, tpWithNormal: 0, tpCounterNormal: 0, tpCounterStrong: 0 });
    expect(f.money).toEqual([{ broker: 'demo', money: 35 }, { broker: 'ftmo', money: 20 }]);
    expect(f.pairs[0]).toEqual({ broker: 'demo', symbol: 'EURUSD', r: 1.8 });
  });
});
