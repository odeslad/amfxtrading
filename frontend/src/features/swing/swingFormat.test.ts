import { describe, expect, it } from 'vitest';
import { daysBetween, maeText, priceText, stampText, totalR } from './swingFormat';

describe('swing format (spec 100)', () => {
  it('shows prices with the pair\'s decimals and times on the candles\' clock', () => {
    expect(priceText('EURGBP', 0.83473)).toBe('0.83473');
    expect(priceText('USDJPY.r', 160.7231)).toBe('160.723');
    expect(stampText('2026-12-09T02:00:00.000Z')).toBe('09/12 02:00');
  });

  it('counts whole calendar days, never below zero', () => {
    expect(daysBetween('2026-12-09T02:00:00.000Z', '2026-12-09')).toBe(0);
    expect(daysBetween('2026-12-04T15:00:00.000Z', '2026-12-09')).toBe(5);
    expect(daysBetween('2026-12-04T23:00:00.000Z', '2026-12-05T01:00:00.000Z')).toBe(1);
    expect(daysBetween('2026-12-09T02:00:00.000Z', '2026-12-08')).toBe(0);
  });

  it('adds the R of the trades, an open one without bid counting nothing', () => {
    expect(totalR([{ r: 0.84 }, { r: -0.54 }, { r: null }])).toBe(0.3);
    expect(totalR([])).toBe(0);
  });

  it('writes the MAE in R, zero for a trade without one (spec 106)', () => {
    expect(maeText(-0.31)).toBe('-0.31R');
    expect(maeText(0)).toBe('0.00R');
    expect(maeText(undefined)).toBe('0.00R');
  });
});
