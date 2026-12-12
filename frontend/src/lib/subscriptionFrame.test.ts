import { describe, expect, it } from 'vitest';
import { subscriptionFrame } from './subscriptionFrame';

describe('subscriptionFrame (spec 100)', () => {
  it('sends the tick pairs alone when nobody asks for swing, as before', () => {
    expect(JSON.parse(subscriptionFrame(['darwinex|EURUSD', 'solidary III|GBPJPY'], false))).toEqual({
      type: 'subscribe',
      ticks: [{ broker: 'darwinex', symbol: 'EURUSD' }, { broker: 'solidary III', symbol: 'GBPJPY' }],
    });
  });

  it('merges the tick pairs of the charts and the swing flag of the watchlist in one frame', () => {
    expect(JSON.parse(subscriptionFrame(['darwinex|EURUSD'], true))).toEqual({
      type: 'subscribe', ticks: [{ broker: 'darwinex', symbol: 'EURUSD' }], swing: true,
    });
  });

  it('keeps the swing flag with no tick pair, and drops it once nobody asks', () => {
    expect(JSON.parse(subscriptionFrame([], true))).toEqual({ type: 'subscribe', ticks: [], swing: true });
    expect(JSON.parse(subscriptionFrame([], false))).toEqual({ type: 'subscribe', ticks: [] });
  });

  it('reads a broker name holding the separator by its last one', () => {
    expect(JSON.parse(subscriptionFrame(['a|b|EURUSD'], false)).ticks).toEqual([{ broker: 'a|b', symbol: 'EURUSD' }]);
  });
});
