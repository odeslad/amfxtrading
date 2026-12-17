import { describe, expect, it } from 'vitest';
import { ALL_BROKERS, dayTotals, deskFilter, ofDesk, pairTotals, summaryOf, type StatsData, type StatsSignal } from './statsMath';

const signal = (day: string, symbol: string, crossAt: string, r: number, mfeR: number | null = null, broker = 'darwinex'): StatsSignal =>
  ({ day, broker, symbol, crossAt, r, mfeR, riskPips: 5 });

// Candles' clock: the day starts at 00:00 = 23:00 Madrid, so 10:00 there is 09:00 Madrid.
const data: StatsData = {
  days: ['2026-12-01', '2026-12-02', '2026-12-03'],
  signals: [
    signal('2026-12-01', 'EURUSD', '2026-12-01T01:00:00Z', -1, 0.5),
    signal('2026-12-01', 'EURUSD', '2026-12-01T10:00:00Z', 1.5, 2.4),
    signal('2026-12-01', 'USDCAD', '2026-12-01T12:00:00Z', 0.8, 3.1, 'ftmo'),
    signal('2026-12-03', 'USDCAD', '2026-12-03T02:00:00Z', -1, 0.2),
  ],
};
const OFF = { tpWithStrong: 0, tpWithNormal: 0, tpCounterNormal: 0, tpCounterStrong: 0 };
const ALL = { fromHour: 23, tps: OFF };

describe('dayTotals', () => {
  it('adds the signals of each stored day, 0R for a day without any', () => {
    expect(dayTotals(data, ALL)).toEqual([
      { day: '2026-12-01', r: 1.3 },
      { day: '2026-12-02', r: 0 },
      { day: '2026-12-03', r: -1 },
    ]);
  });

  it('keeps only the signals from the From hour', () => {
    expect(dayTotals(data, { fromHour: 9, tps: OFF })[0]).toEqual({ day: '2026-12-01', r: 2.3 });
  });

  it('closes a signal at the TP of its case when its MFE reached it (spec 095)', () => {
    expect(dayTotals(data, { fromHour: 23, tps: { ...OFF, tpWithNormal: 2 } })[0]).toEqual({ day: '2026-12-01', r: 3 });
    const strong = { ...data, signals: data.signals.map(s => ({ ...s, direction: 'buy' as const, d1State: 'strong_bull' as const })) };
    expect(dayTotals(strong, { fromHour: 23, tps: { ...OFF, tpWithStrong: 2 } })[0]).toEqual({ day: '2026-12-01', r: 3 });
    expect(dayTotals(strong, { fromHour: 23, tps: { ...OFF, tpWithNormal: 2 } })[0]).toEqual({ day: '2026-12-01', r: 1.3 });
  });

  it('skips the signals inside the strategy pause (spec 093)', () => {
    // 01:00 on the candles' clock is 00:00 Madrid, inside a 22:45–01:00 pause.
    expect(dayTotals(data, { ...ALL, pause: { from: 22 * 60 + 45, to: 60 } })[0]).toEqual({ day: '2026-12-01', r: 2.3 });
  });

  it('ignores signals of a day that is not stored', () => {
    expect(dayTotals({ days: ['2026-12-02'], signals: data.signals }, ALL)).toEqual([{ day: '2026-12-02', r: 0 }]);
  });
});

describe('pairTotals', () => {
  it('adds each pair over the range, best to worst', () => {
    expect(pairTotals(data, ALL)).toEqual([
      { broker: 'darwinex', symbol: 'EURUSD', r: 0.5 },
      { broker: 'ftmo', symbol: 'USDCAD', r: 0.8 },
      { broker: 'darwinex', symbol: 'USDCAD', r: -1 },
    ].sort((a, b) => b.r - a.r));
  });
});

describe('summaryOf', () => {
  it('gives the total, average, counts, best and worst day', () => {
    expect(summaryOf(dayTotals(data, ALL))).toEqual({
      total: 0.3,
      average: 0.1,
      positive: 1,
      negative: 1,
      best: { day: '2026-12-01', r: 1.3 },
      worst: { day: '2026-12-03', r: -1 },
    });
  });

  it('is empty without days', () => {
    expect(summaryOf([])).toEqual({ total: 0, average: null, positive: 0, negative: 0, best: null, worst: null });
  });
});

describe('the desk (spec 102)', () => {
  it('keeps one broker, or all, under the pairs of the variant', () => {
    expect(ofDesk(data.signals, 'ftmo', { pairs: ['EURUSD', 'USDCAD'] })).toHaveLength(1);
    expect(ofDesk(data.signals, ALL_BROKERS, { pairs: ['USDCAD'] }).map(s => s.day)).toEqual(['2026-12-01', '2026-12-03']);
    expect(ofDesk(data.signals, 'darwinex', { pairs: [] })).toEqual([]);
  });

  it('builds the filter from the variant hour and the strategy pause and TPs', () => {
    const settings = { ...OFF, tpWithStrong: 3, pauseFrom: 1365, pauseTo: 60 };
    expect(deskFilter(settings, { fromHour: 9 })).toEqual({ fromHour: 9, tps: settings, pause: { from: 1365, to: 60 } });
  });
});
