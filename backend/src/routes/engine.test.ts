import { describe, expect, it, vi } from 'vitest';

vi.mock('../config', () => ({ config: { brokers: [] } }));
vi.mock('../db/client', () => ({ db: {} }));

import { parseEngineSettings, parseEventsQuery, settingsText } from './engine';

const valid = { on: true, brokers: ['demo'], fromHour: 23, target: 2, spreadSaving: true, riskPct: 0.5, pauseFrom: 1365, pauseTo: 120, spreadRatio: 2, spreadWindow: 10 };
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

  it('spec 080: checks the tunable rules against their lists; missing = default', () => {
    expect(() => parseEngineSettings({ ...valid, riskPct: 3 }, known)).toThrow('riskPct');
    expect(() => parseEngineSettings({ ...valid, pauseFrom: 23 * 60 }, known)).toThrow('pauseFrom');
    expect(() => parseEngineSettings({ ...valid, pauseTo: 7 * 60 }, known)).toThrow('pauseTo');
    expect(() => parseEngineSettings({ ...valid, spreadRatio: 4 }, known)).toThrow('spreadRatio');
    expect(() => parseEngineSettings({ ...valid, spreadWindow: 20 }, known)).toThrow('spreadWindow');
    expect(parseEngineSettings({ ...valid, riskPct: 1, pauseFrom: 1260, pauseTo: 360, spreadRatio: 0, spreadWindow: 30 }, known))
      .toMatchObject({ riskPct: 1, pauseFrom: 1260, pauseTo: 360, spreadRatio: 0, spreadWindow: 30 });
    const old = { on: true, brokers: ['demo'], fromHour: 23, target: 2, spreadSaving: true };
    expect(parseEngineSettings(old, known)).toEqual(valid);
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
    expect(settingsText({ ...valid, brokers: ['demo', 'ftmo'], fromHour: 8 })).toBe('On · DEMO+FTMO · From 08:00 · Target 2R · Risk 0.5% · Pause 22:45–02:00 · Spread 2×/10m · spread saving on');
    expect(settingsText({ ...valid, on: false, brokers: [], target: 0, spreadSaving: false, riskPct: 1, spreadRatio: 0 })).toBe('Off · no accounts · From 23:00 · Target Off · Risk 1% · Pause 22:45–02:00 · Spread off · spread saving off');
  });
});
