import { describe, expect, it } from 'vitest';
import { PRUNE_GRACE_MS, brokerOfKey, stalePins } from './pinnedPositions';

describe('stalePins', () => {
  it('keeps pins of brokers that have not reported yet', () => {
    expect(stalePins(['a:1'], new Set(), new Set(), new Map(), 0)).toEqual([]);
  });

  it('keeps an open pin', () => {
    expect(stalePins(['a:1'], new Set(['a:1']), new Set(['a']), new Map(), 0)).toEqual([]);
  });

  it('drops a missing pin only after the grace period', () => {
    const missing = new Map<string, number>();
    expect(stalePins(['a:1'], new Set(), new Set(['a']), missing, 1000)).toEqual([]);
    expect(stalePins(['a:1'], new Set(), new Set(['a']), missing, 1000 + PRUNE_GRACE_MS)).toEqual(['a:1']);
  });

  it('resets the wait when the ticket comes back', () => {
    const missing = new Map<string, number>();
    stalePins(['a:1'], new Set(), new Set(['a']), missing, 0);
    stalePins(['a:1'], new Set(['a:1']), new Set(['a']), missing, 1000);
    expect(stalePins(['a:1'], new Set(), new Set(['a']), missing, PRUNE_GRACE_MS)).toEqual([]);
  });

  it('reads the broker of a key with colons in its name', () => {
    expect(brokerOfKey('solidary: ii:42')).toBe('solidary: ii');
  });
});
