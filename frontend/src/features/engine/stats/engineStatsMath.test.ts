import { describe, expect, it } from 'vitest';
import { dayTotals, summaryOf, type StatsFilter, type StatsSignal } from '../../watchlist/stats/statsMath';
import { engineFigures, type EngineStatsTrade, type ListDesk } from './engineStatsMath';

const trade = (over: Partial<EngineStatsTrade>): EngineStatsTrade => ({
  day: '2026-12-07', broker: 'demo', symbol: 'EURUSD', direction: 'buy', crossAt: '2026-12-07T04:00:00Z', ticket: 1,
  r: 1, money: 50, ...over,
});

const signal = (day: string, broker: string, r: number, mfeR: number | null = null): StatsSignal =>
  ({ day, broker, symbol: 'EURUSD', crossAt: `${day}T10:00:00Z`, r, mfeR, riskPips: 5, direction: 'buy', d1State: 'bull' });

const OFF = { tpWithStrong: 0, tpWithNormal: 0, tpCounterNormal: 0, tpCounterStrong: 0 };
const filter: StatsFilter = { fromHour: 23, tps: OFF };

describe('engineFigures', () => {
  const days = ['2026-12-07', '2026-12-08', '2026-12-09'];
  const data = {
    days,
    trades: [
      trade({ r: 1.8, money: 90 }),
      trade({ ticket: 2, symbol: 'GBPUSD', r: -1.1, money: -55 }),
      trade({ ticket: 3, day: '2026-12-08', broker: 'ftmo', r: 0.5, money: 20 }),
    ],
  };
  const demo: ListDesk = { signals: [signal('2026-12-07', 'demo', 2.5), signal('2026-12-07', 'demo', 1.5), signal('2026-12-09', 'demo', -1)], filter };
  const ftmo: ListDesk = { signals: [signal('2026-12-08', 'ftmo', -1), signal('2026-12-08', 'ftmo', 0.6)], filter };

  it('adds the engine R per day, counting days without trades', () => {
    const f = engineFigures(data, []);
    expect(f.days).toEqual([{ day: '2026-12-07', r: 0.7 }, { day: '2026-12-08', r: 0.5 }, { day: '2026-12-09', r: 0 }]);
    expect(f.engine).toMatchObject({ total: 1.2, trades: 3, winRate: 67, avgPerTrade: 0.4, positive: 2, negative: 0 });
  });

  it('takes the list from the watchlist stats of the desk, whatever the engine traded (spec 102)', () => {
    const f = engineFigures(data, [demo]);
    const watchlist = dayTotals({ days, signals: demo.signals }, filter);
    expect([...f.listDays.entries()].map(([day, r]) => ({ day, r }))).toEqual(watchlist);
    expect(f.listDays.get('2026-12-07')).toBe(4);
    expect(f.list).toMatchObject({ ...summaryOf(watchlist), trades: 3, winRate: 67, avgPerTrade: 1 });
  });

  it('adds the desks of several accounts day by day', () => {
    const f = engineFigures(data, [demo, ftmo]);
    expect(f.listDays.get('2026-12-08')).toBe(-0.4);
    expect(f.list).toMatchObject({ total: 2.6, trades: 5, positive: 1, negative: 2 });
  });

  it('applies the desk filter, as the Watchlist stats do', () => {
    const capped: ListDesk = { signals: [signal('2026-12-07', 'demo', 0.4, 3.2)], filter: { fromHour: 23, tps: { ...OFF, tpWithNormal: 2 } } };
    expect(engineFigures(data, [capped]).list.total).toBe(2);
  });

  it('shows the list with no engine trades', () => {
    const f = engineFigures({ days, trades: [] }, [demo]);
    expect(f.engine).toMatchObject({ total: 0, trades: 0, winRate: null });
    expect(f.list).toMatchObject({ total: 3, trades: 3 });
  });

  it('sums money per account and R per pair', () => {
    const f = engineFigures(data, []);
    expect(f.money).toEqual([{ broker: 'demo', money: 35 }, { broker: 'ftmo', money: 20 }]);
    expect(f.pairs[0]).toEqual({ broker: 'demo', symbol: 'EURUSD', r: 1.8 });
  });
});
