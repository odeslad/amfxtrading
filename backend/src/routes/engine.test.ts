import { describe, expect, it, vi } from 'vitest';

vi.mock('../config', () => ({ config: { brokers: [] } }));
vi.mock('../db/client', () => ({ db: {} }));

import { parseEngineSettings, parseEventsQuery, settingsText } from './engine';

const valid = { on: true, brokers: ['demo'], fromHour: 23, target: 2, spreadSaving: true };
const known = ['demo', 'ftmo'];

describe('parseEngineSettings', () => {
  it('accepts valid settings and drops repeated brokers', () => {
    expect(parseEngineSettings({ ...valid, brokers: ['demo', 'ftmo', 'demo'] }, known)).toEqual({ ...valid, brokers: ['demo', 'ftmo'] });
    expect(parseEngineSettings({ ...valid, brokers: [] }, known).brokers).toEqual([]);
  });

  it('rejects unknown brokers, bad hours, targets outside the list and missing flags', () => {
    expect(() => parseEngineSettings({ ...valid, brokers: ['nope'] }, known)).toThrow('brokers');
    expect(() => parseEngineSettings({ ...valid, fromHour: 24 }, known)).toThrow('fromHour');
    expect(() => parseEngineSettings({ ...valid, fromHour: 8.5 }, known)).toThrow('fromHour');
    expect(() => parseEngineSettings({ ...valid, target: 2.5 }, known)).toThrow('target');
    expect(() => parseEngineSettings({ ...valid, on: 'yes' }, known)).toThrow('on');
    expect(() => parseEngineSettings({ ...valid, spreadSaving: undefined }, known)).toThrow('spreadSaving');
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

describe('settingsText', () => {
  it('reads like the screen', () => {
    expect(settingsText({ on: true, brokers: ['demo', 'ftmo'], fromHour: 8, target: 2, spreadSaving: true })).toBe('On · DEMO+FTMO · From 08:00 · Target 2R · spread saving on');
    expect(settingsText({ on: false, brokers: [], fromHour: 23, target: 0, spreadSaving: false })).toBe('Off · no accounts · From 23:00 · Target Off · spread saving off');
  });
});
