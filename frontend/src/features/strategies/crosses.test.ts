import { describe, expect, it } from 'vitest';
import { inVariant } from './crosses';

describe('inVariant (spec 094)', () => {
  const variant = { pairs: ['EURUSD', 'USDJPY'] };

  it('keeps the variant pairs, with or without a broker suffix', () => {
    expect(inVariant(variant, 'EURUSD')).toBe(true);
    expect(inVariant(variant, 'usdjpy.r')).toBe(true);
  });

  it('drops the other pairs', () => {
    expect(inVariant(variant, 'GBPUSD')).toBe(false);
  });
});
