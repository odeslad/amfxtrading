import { describe, expect, it, vi } from 'vitest';

vi.mock('../config', () => ({ config: { brokers: [] } }));
vi.mock('../db/client', () => ({ db: {} }));

import { parseEventsQuery, parseMasterSwitch } from './engine';


describe('parseMasterSwitch', () => {
  it('reads on and nothing else', () => {
    expect(parseMasterSwitch({ on: false })).toBe(false);
    expect(() => parseMasterSwitch({ on: 'yes' })).toThrow('on');
  });
});

describe('parseEventsQuery', () => {
  it('reads broker, before and limit, 50 by default', () => {
    expect(parseEventsQuery({})).toEqual({ broker: undefined, before: undefined, limit: 50 });
    expect(parseEventsQuery({ broker: 'demo', before: '40', limit: '20' })).toEqual({ broker: 'demo', before: 40, limit: 20 });
  });

  it('rejects bad numbers and too many', () => {
    expect(() => parseEventsQuery({ limit: '0' })).toThrow('limit');
    expect(() => parseEventsQuery({ limit: '201' })).toThrow('limit');
    expect(() => parseEventsQuery({ before: 'x' })).toThrow('before');
    expect(() => parseEventsQuery({ broker: '' })).toThrow('broker');
  });
});
