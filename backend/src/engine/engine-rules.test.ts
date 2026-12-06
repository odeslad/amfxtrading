import { describe, expect, it } from 'vitest';
import { clockText, inOpeningHours, spreadTooWide, crossedFrom, entryOrder, isEngineMagic, isManualChange, limitStillValid, targetPrice, ENGINE_MAGIC } from './engine-rules';

describe('inOpeningHours (spec 080)', () => {
  // Candles' clock: 00:00 = 23:00 Madrid.
  const at = (madrid: string) => { const [h, m] = madrid.split(':').map(Number); return new Date(Date.UTC(2026, 11, 3, (h - 23 + 24) % 24, m)); };
  it('opens between the end and the start of the pause', () => {
    expect(inOpeningHours(at('02:00'), 1365, 120)).toBe(true);
    expect(inOpeningHours(at('01:55'), 1365, 120)).toBe(false);
    expect(inOpeningHours(at('22:40'), 1365, 120)).toBe(true);
    expect(inOpeningHours(at('22:45'), 1365, 120)).toBe(false);
    expect(inOpeningHours(at('21:00'), 20 * 60, 6 * 60)).toBe(false);
    expect(inOpeningHours(at('05:59'), 20 * 60, 6 * 60)).toBe(false);
    expect(inOpeningHours(at('06:00'), 20 * 60, 6 * 60)).toBe(true);
    expect(inOpeningHours(at('00:30'), 1365, 0)).toBe(true);
    expect(inOpeningHours(at('23:30'), 1365, 0)).toBe(false);
  });
});

describe('spreadTooWide (spec 080)', () => {
  it('uses the ratio and never skips with Off', () => {
    expect(spreadTooWide(3, 1, 2)).toBe(true);
    expect(spreadTooWide(3, 1, 3)).toBe(false);
    expect(spreadTooWide(1.6, 1, 1.5)).toBe(true);
    expect(spreadTooWide(100, 1, 0)).toBe(false);
    expect(spreadTooWide(3, null, 2)).toBe(false);
  });
});

describe('clockText', () => {
  it('writes hh:mm', () => {
    expect(clockText(1365)).toBe('22:45');
    expect(clockText(120)).toBe('02:00');
  });
});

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
