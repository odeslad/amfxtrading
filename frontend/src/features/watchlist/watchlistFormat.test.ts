import { describe, expect, it } from 'vitest';
import { turnedFrom } from './watchlistFormat';

describe('turnedFrom (spec 098)', () => {
  it('gives the earlier side when a day signal went the other way', () => {
    expect(turnedFrom({ direction: 'buy', daySignals: [{ direction: 'sell' }, { direction: 'sell' }] })).toBe('sell');
    expect(turnedFrom({ direction: 'sell', daySignals: [{ direction: 'buy' }, { direction: 'sell' }] })).toBe('buy');
  });

  it("gives nothing when every signal went the row's way or there is none", () => {
    expect(turnedFrom({ direction: 'buy', daySignals: [{ direction: 'buy' }] })).toBeNull();
    expect(turnedFrom({ direction: 'sell', daySignals: [] })).toBeNull();
  });
});
