import { describe, expect, it } from 'vitest';
import { aggregate, brokerOffsetHours, parseLine, toStoredTime, type ProviderCandle } from './forextester';

const HOUR_MS = 3_600_000;
const at = (iso: string): number => Date.parse(`${iso}:00Z`);
const hour = (iso: string, open: number, high: number, low: number, close: number): ProviderCandle =>
  ({ time: at(iso), open, high, low, close });
const flat = (iso: string, price = 1.1): ProviderCandle => hour(iso, price, price, price, price);

describe('parseLine', () => {
  it('reads a candle with its time in GMT', () => {
    expect(parseLine('EURUSD,20260706,0500,1.14328,1.14332,1.14228,1.14235,3884420000')).toEqual({
      symbol: 'EURUSD', time: at('2026-07-06T05:00'), open: 1.14328, high: 1.14332, low: 1.14228, close: 1.14235,
    });
  });

  it('accepts a trailing line break and a lower case ticker', () => {
    expect(parseLine('eurusd,20150101,2200,1.2,1.3,1.1,1.25,1\r').symbol).toBe('EURUSD');
  });

  it.each([
    ['the header', '<TICKER>,<DTYYYYMMDD>,<TIME>,<OPEN>,<HIGH>,<LOW>,<CLOSE>,<VOL>'],
    ['a missing column', 'EURUSD,20260706,0500,1.14328,1.14332,1.14228,1.14235'],
    ['an empty line', ''],
    ['a date that does not exist', 'EURUSD,20260230,0500,1.1,1.2,1.0,1.1,1'],
    ['a short date', 'EURUSD,2026076,0500,1.1,1.2,1.0,1.1,1'],
    ['an hour past 23', 'EURUSD,20260706,2400,1.1,1.2,1.0,1.1,1'],
    ['a minute past 59', 'EURUSD,20260706,0560,1.1,1.2,1.0,1.1,1'],
    ['a price that is not a number', 'EURUSD,20260706,0500,abc,1.2,1.0,1.1,1'],
    ['a zero price', 'EURUSD,20260706,0500,0,1.2,0,1.1,1'],
    ['a high below the low', 'EURUSD,20260706,0500,1.1,1.0,1.2,1.1,1'],
    ['a close above the high', 'EURUSD,20260706,0500,1.1,1.2,1.0,1.3,1'],
    ['an open below the low', 'EURUSD,20260706,0500,0.9,1.2,1.0,1.1,1'],
  ])('rejects %s', (_name, line) => {
    expect(() => parseLine(line)).toThrow();
  });
});

describe('brokerOffsetHours', () => {
  it('is 3 hours in summer and 2 in winter', () => {
    expect(brokerOffsetHours(at('2026-07-06T05:00'))).toBe(3);
    expect(brokerOffsetHours(at('2026-01-19T07:00'))).toBe(2);
  });

  it('changes on the second Sunday of March at 07:00 GMT', () => {
    expect(brokerOffsetHours(at('2026-03-08T06:59'))).toBe(2);
    expect(brokerOffsetHours(at('2026-03-08T07:00'))).toBe(3);
  });

  it('changes back on the first Sunday of November at 06:00 GMT', () => {
    expect(brokerOffsetHours(at('2026-11-01T05:59'))).toBe(3);
    expect(brokerOffsetHours(at('2026-11-01T06:00'))).toBe(2);
  });

  it('follows the calendar of each year', () => {
    expect(brokerOffsetHours(at('2015-03-08T07:00'))).toBe(3);
    expect(brokerOffsetHours(at('2015-03-07T12:00'))).toBe(2);
    expect(brokerOffsetHours(at('2015-11-01T06:00'))).toBe(2);
    expect(brokerOffsetHours(at('2015-10-31T12:00'))).toBe(3);
  });

  it('gives the stored hours checked against a broker', () => {
    expect(toStoredTime(at('2026-07-06T05:00'))).toBe(at('2026-07-06T08:00'));
    expect(toStoredTime(at('2026-01-19T07:00'))).toBe(at('2026-01-19T09:00'));
  });

  it('opens the week on Monday at 00:00 in both seasons', () => {
    expect(toStoredTime(at('2026-07-05T21:00'))).toBe(at('2026-07-06T00:00'));
    expect(toStoredTime(at('2026-11-08T22:00'))).toBe(at('2026-11-09T00:00'));
  });
});

describe('aggregate', () => {
  it('builds H4 blocks from 00:00', () => {
    const h1 = [
      hour('2026-07-06T00:00', 1.10, 1.12, 1.09, 1.11),
      hour('2026-07-06T03:00', 1.11, 1.15, 1.10, 1.14),
      hour('2026-07-06T04:00', 1.14, 1.16, 1.13, 1.15),
      hour('2026-07-06T07:00', 1.15, 1.15, 1.08, 1.09),
    ];
    expect(aggregate(h1, 'H4')).toEqual([
      hour('2026-07-06T00:00', 1.10, 1.15, 1.09, 1.14),
      hour('2026-07-06T04:00', 1.14, 1.16, 1.08, 1.09),
    ]);
  });

  it('builds one D1 per date, none on a Sunday', () => {
    const h1 = [
      hour('2026-07-03T00:00', 1.10, 1.12, 1.09, 1.11),
      hour('2026-07-03T23:00', 1.11, 1.13, 1.10, 1.12),
      hour('2026-07-06T00:00', 1.12, 1.14, 1.11, 1.13),
      hour('2026-07-06T23:00', 1.13, 1.13, 1.05, 1.06),
    ];
    const d1 = aggregate(h1, 'D1');
    expect(d1).toEqual([
      hour('2026-07-03T00:00', 1.10, 1.13, 1.09, 1.12),
      hour('2026-07-06T00:00', 1.12, 1.14, 1.05, 1.06),
    ]);
    expect(d1.map(c => new Date(c.time).getUTCDay())).toEqual([5, 1]);
  });

  it('stores a week on the Sunday before its Monday', () => {
    const h1 = [
      hour('2026-07-06T00:00', 1.10, 1.12, 1.09, 1.11),
      hour('2026-07-10T23:00', 1.11, 1.20, 1.10, 1.19),
      hour('2026-07-13T00:00', 1.19, 1.21, 1.18, 1.20),
    ];
    expect(aggregate(h1, 'W1')).toEqual([
      hour('2026-07-05T00:00', 1.10, 1.20, 1.09, 1.19),
      hour('2026-07-12T00:00', 1.19, 1.21, 1.18, 1.20),
    ]);
  });

  it('keeps a week that starts late', () => {
    const w1 = aggregate([flat('2026-01-19T02:00'), flat('2026-01-23T23:00')], 'W1');
    expect(w1.map(c => c.time)).toEqual([at('2026-01-18T00:00')]);
  });

  it('keeps a short group', () => {
    const friday = [flat('2026-12-25T00:00'), flat('2026-12-25T01:00')];
    expect(aggregate(friday, 'D1')).toHaveLength(1);
    expect(aggregate(friday, 'H4')).toHaveLength(1);
  });

  it('leaves its input untouched', () => {
    const h1 = [hour('2026-07-06T00:00', 1.10, 1.12, 1.09, 1.11), hour('2026-07-06T01:00', 1.11, 1.30, 1.00, 1.20)];
    const copy = structuredClone(h1);
    aggregate(h1, 'D1');
    expect(h1).toEqual(copy);
  });

  it('rejects candles out of time order', () => {
    expect(() => aggregate([flat('2026-07-07T00:00'), flat('2026-07-06T00:00')], 'D1')).toThrow();
  });

  it('is empty without candles', () => {
    expect(aggregate([], 'H4')).toEqual([]);
  });

  it('spans a full day in six H4 candles', () => {
    const day = Array.from({ length: 24 }, (_, i) => ({ ...flat('2026-07-06T00:00'), time: at('2026-07-06T00:00') + i * HOUR_MS }));
    expect(aggregate(day, 'H4')).toHaveLength(6);
  });
});
