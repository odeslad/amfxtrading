import { beforeEach, describe, expect, it } from 'vitest';
import { averageSpread, clearSpreads, firstSpread, recordSpread } from './spreads';

const t0 = Date.parse('2026-12-15T10:00:00Z');
const minutes = (n: number): number => t0 + n * 60_000;

beforeEach(() => clearSpreads());

describe('averageSpread', () => {
  it('is null for a pair without ticks', () => {
    expect(averageSpread('darwinex', 'EURUSD', t0)).toBeNull();
  });

  it('averages every tick of the last 10 minutes', () => {
    recordSpread('darwinex', 'EURUSD', 1.1, 1.1001, minutes(0));
    recordSpread('darwinex', 'EURUSD', 1.1, 1.1003, minutes(0) + 500);
    recordSpread('darwinex', 'EURUSD', 1.1, 1.1002, minutes(4));
    expect(averageSpread('darwinex', 'EURUSD', minutes(5))).toBeCloseTo(0.0002, 10);
  });

  it('leaves out the ticks older than 10 minutes', () => {
    recordSpread('darwinex', 'EURUSD', 1.1, 1.1009, minutes(0));
    recordSpread('darwinex', 'EURUSD', 1.1, 1.1001, minutes(8));
    expect(averageSpread('darwinex', 'EURUSD', minutes(9))).toBeCloseTo(0.0005, 10);
    expect(averageSpread('darwinex', 'EURUSD', minutes(10))).toBeCloseTo(0.0001, 10);
  });

  it('is null again once every tick is older than 10 minutes', () => {
    recordSpread('darwinex', 'EURUSD', 1.1, 1.1001, minutes(0));
    expect(averageSpread('darwinex', 'EURUSD', minutes(10))).toBeNull();
  });

  it('keeps brokers and pairs apart', () => {
    recordSpread('darwinex', 'EURUSD', 1.1, 1.1001, minutes(0));
    recordSpread('darwinex', 'USDJPY', 150, 150.02, minutes(0));
    recordSpread('ftmo', 'EURUSD', 1.1, 1.1004, minutes(0));
    expect(averageSpread('darwinex', 'EURUSD', minutes(1))).toBeCloseTo(0.0001, 10);
    expect(averageSpread('darwinex', 'USDJPY', minutes(1))).toBeCloseTo(0.02, 10);
    expect(averageSpread('ftmo', 'EURUSD', minutes(1))).toBeCloseTo(0.0004, 10);
  });

  it('ignores a tick without a usable bid and ask', () => {
    recordSpread('darwinex', 'EURUSD', 0, 0, minutes(0));
    recordSpread('darwinex', 'EURUSD', 1.1, 1.0999, minutes(0));
    expect(averageSpread('darwinex', 'EURUSD', minutes(1))).toBeNull();
  });

  it('keeps at most 10 minutes of sums per pair', () => {
    for (let m = 0; m < 30; m++) recordSpread('darwinex', 'EURUSD', 1.1, 1.1001 + m * 0.0001, minutes(m));
    expect(averageSpread('darwinex', 'EURUSD', minutes(29))).toBeCloseTo(0.0001 + 24.5 * 0.0001, 10);
  });
});

describe('firstSpread (spec 112)', () => {
  it('is null when no broker has ticks of the pair', () => {
    recordSpread('darwinex', 'GBPUSD', 1.3, 1.3002, minutes(0));
    expect(firstSpread(['darwinex', 'ftmo'], 'EURUSD', minutes(1))).toBeNull();
    expect(firstSpread([], 'EURUSD', minutes(1))).toBeNull();
  });

  it('is the spread of the only broker with ticks', () => {
    recordSpread('ftmo', 'EURUSD', 1.1, 1.1003, minutes(0));
    expect(firstSpread(['darwinex', 'ftmo'], 'EURUSD', minutes(1))).toBeCloseTo(0.0003, 10);
  });

  it('is the spread of the first broker in the list that has one', () => {
    recordSpread('ftmo', 'EURUSD', 1.1, 1.1003, minutes(0));
    recordSpread('darwinex', 'EURUSD', 1.1, 1.1001, minutes(0));
    expect(firstSpread(['darwinex', 'ftmo'], 'EURUSD', minutes(1))).toBeCloseTo(0.0001, 10);
    expect(firstSpread(['ftmo', 'darwinex'], 'EURUSD', minutes(1))).toBeCloseTo(0.0003, 10);
  });

  it('skips a broker whose ticks are older than the window', () => {
    recordSpread('darwinex', 'EURUSD', 1.1, 1.1001, minutes(0));
    recordSpread('ftmo', 'EURUSD', 1.1, 1.1003, minutes(20));
    expect(firstSpread(['darwinex', 'ftmo'], 'EURUSD', minutes(21))).toBeCloseTo(0.0003, 10);
  });
});
