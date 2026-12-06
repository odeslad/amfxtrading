import { describe, expect, it } from 'vitest';
import { crossedFrom, entryOrder, isEngineMagic, isManualChange, limitStillValid, targetPrice, ENGINE_MAGIC } from './engine-rules';

describe('crossedFrom', () => {
  it('counts the hour on the Madrid clock (the day starts at 23:00)', () => {
    expect(crossedFrom(new Date('2026-12-03T00:10:00Z'), 23)).toBe(true);
    expect(crossedFrom(new Date('2026-12-03T09:00:00Z'), 8)).toBe(true);
    expect(crossedFrom(new Date('2026-12-03T08:55:00Z'), 8)).toBe(false);
  });
});

describe('entryOrder', () => {
  it('buys at market when the ASK is at or below the signal price, else a buy limit', () => {
    expect(entryOrder('buy', 1.1000, 1.0998, 1.1000, true)).toEqual({ kind: 'market' });
    expect(entryOrder('buy', 1.1000, 1.0999, 1.1001, true)).toEqual({ kind: 'limit', price: 1.1000 });
  });

  it('sells at market when the BID is at or above the signal price, else a sell limit', () => {
    expect(entryOrder('sell', 1.1000, 1.1000, 1.1002, true)).toEqual({ kind: 'market' });
    expect(entryOrder('sell', 1.1000, 1.0999, 1.1001, true)).toEqual({ kind: 'limit', price: 1.1000 });
  });

  it('always at market with spread saving off', () => {
    expect(entryOrder('buy', 1.1000, 1.0999, 1.1001, false)).toEqual({ kind: 'market' });
  });
});

describe('targetPrice', () => {
  it('puts T risks away from the entry, none when off', () => {
    expect(targetPrice('buy', 1.1000, 1.0990, 2)).toBeCloseTo(1.1020);
    expect(targetPrice('sell', 1.1000, 1.1010, 1.5)).toBeCloseTo(1.0985);
    expect(targetPrice('buy', 1.1000, 1.0990, 0)).toBeNull();
  });
});

describe('limitStillValid', () => {
  it('drops a buy limit once the BID touches the stop, a sell limit once the ASK does', () => {
    expect(limitStillValid('buy', 1.0990, 1.0991, 1.0993)).toBe(true);
    expect(limitStillValid('buy', 1.0990, 1.0990, 1.0992)).toBe(false);
    expect(limitStillValid('sell', 1.1010, 1.1007, 1.1009)).toBe(true);
    expect(limitStillValid('sell', 1.1010, 1.1008, 1.1010)).toBe(false);
  });
});

describe('isManualChange', () => {
  it('notices a moved stop or take profit, not a rounding', () => {
    expect(isManualChange({ sl: 1.0990, tp: null }, { sl: 1.0990, tp: 0 })).toBe(false);
    expect(isManualChange({ sl: 1.0990, tp: 1.1020 }, { sl: 1.09900000001, tp: 1.1020 })).toBe(false);
    expect(isManualChange({ sl: 1.0990, tp: null }, { sl: 1.0995, tp: 0 })).toBe(true);
    expect(isManualChange({ sl: 1.0990, tp: 1.1020 }, { sl: 1.0990, tp: 0 })).toBe(true);
  });
});

describe('isEngineMagic', () => {
  it('tells the engine orders apart', () => {
    expect(isEngineMagic(ENGINE_MAGIC)).toBe(true);
    expect(isEngineMagic(0)).toBe(false);
  });
});
