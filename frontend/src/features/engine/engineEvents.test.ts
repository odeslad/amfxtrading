import { describe, expect, it } from 'vitest';
import { actionTone, madridTime, withLiveEvent, type EngineEvent } from './engineEvents';

const event = (id: number, broker: string | null = 'demo'): EngineEvent => ({
  id, at: '2026-12-07T08:35:04.000Z', broker, symbol: 'EURUSD', crossAt: null, direction: 'buy', action: 'open', detail: '',
});

describe('engine events', () => {
  it('puts a live event on top once, for the chosen account', () => {
    const list = [event(2), event(1)];
    expect(withLiveEvent(list, event(3), '').map(e => e.id)).toEqual([3, 2, 1]);
    expect(withLiveEvent(list, event(2), '')).toBe(list);
    expect(withLiveEvent(list, event(3, 'ftmo'), 'demo')).toBe(list);
    expect(withLiveEvent(list, event(3, null), 'demo')).toBe(list);
  });

  it('tones the actions and shows Madrid time', () => {
    expect(actionTone('open')).toBe('green');
    expect(actionTone('reject')).toBe('red');
    expect(actionTone('skip')).toBe('gold');
    expect(actionTone('close')).toBe('neutral');
    expect(madridTime('2026-12-07T08:35:04.000Z')).toBe('07/12 09:35:04');
  });
});
