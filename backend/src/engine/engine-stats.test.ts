import { describe, expect, it, vi } from 'vitest';

vi.mock('../db/client', () => ({ db: {} }));

import { engineStatsTrades, type ClosedTradeRow, type EngineEntryRow } from './engine-stats';

const at = new Date('2026-12-07T04:05:00Z');
const entry = (over: Partial<EngineEntryRow> = {}): EngineEntryRow => ({
  broker: 'demo', symbol: 'EURUSD', crossAt: at, direction: 'buy', price: 1.1000, stop: 1.0990, ticket: 7, ...over,
});
const trade = (over: Partial<ClosedTradeRow> = {}): ClosedTradeRow => ({
  ticket: 7, broker: 'demo', openPrice: 1.1001, closePrice: 1.1021, profit: 100, swap: -1.5, commission: -3.5, ...over,
});

describe('engineStatsTrades', () => {
  it('R is the fill result over the signal risk; money adds swap and commission', () => {
    const [row] = engineStatsTrades([entry()], [trade()], []);
    expect(row).toMatchObject({ day: '2026-12-07', r: 2, money: 95, listR: null });
  });

  it('a sell gains when the price falls', () => {
    const [row] = engineStatsTrades([entry({ direction: 'sell', stop: 1.1010 })], [trade({ openPrice: 1.1000, closePrice: 1.1010 })], []);
    expect(row.r).toBe(-1);
  });

  it('joins the list result of the same signal', () => {
    const [row] = engineStatsTrades([entry()], [trade()], [{ broker: 'demo', symbol: 'EURUSD', crossAt: new Date(at), r: 2.4, mfeR: 3, direction: 'buy', d1State: 'bull' }]);
    expect(row).toMatchObject({ listR: 2.4, listMfeR: 3, listD1State: 'bull' });
  });

  it('leaves out entries without a closed trade, of another broker, or with no risk', () => {
    expect(engineStatsTrades([entry({ ticket: null })], [trade()], [])).toEqual([]);
    expect(engineStatsTrades([entry()], [trade({ broker: 'ftmo' })], [])).toEqual([]);
    expect(engineStatsTrades([entry({ stop: 1.1000 })], [trade()], [])).toEqual([]);
  });
});
