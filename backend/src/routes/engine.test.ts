import { describe, expect, it, vi } from 'vitest';

vi.mock('../config', () => ({ config: { brokers: [] } }));
vi.mock('../db/client', () => ({ db: {} }));

import { parseAccountSettings, parseEventsQuery, parseMasterSwitch, settingsText } from './engine';

const valid = { on: true, fromHour: 23, target: 2, spreadSaving: true, riskPct: 0.5, pauseFrom: 1365, pauseTo: 120, spreadRatio: 2, spreadWindow: 10, pairsOff: [] as string[] };

describe('parseMasterSwitch', () => {
  it('reads on and nothing else', () => {
    expect(parseMasterSwitch({ on: false })).toBe(false);
    expect(() => parseMasterSwitch({ on: 'yes' })).toThrow('on');
  });
});

describe('parseAccountSettings', () => {
  it('accepts valid settings and drops unknown fields', () => {
    expect(parseAccountSettings({ ...valid, brokers: ['demo'] })).toEqual(valid);
  });

  it('rejects bad hours, targets outside the list and missing flags', () => {
    expect(() => parseAccountSettings({ ...valid, fromHour: 24 })).toThrow('fromHour');
    expect(() => parseAccountSettings({ ...valid, fromHour: 8.5 })).toThrow('fromHour');
    expect(() => parseAccountSettings({ ...valid, target: 2.5 })).toThrow('target');
    expect(() => parseAccountSettings({ ...valid, on: 'yes' })).toThrow('on');
    expect(() => parseAccountSettings({ ...valid, spreadSaving: undefined })).toThrow('spreadSaving');
  });

  it('checks the tunable rules against their lists, all required', () => {
    expect(() => parseAccountSettings({ ...valid, riskPct: 3 })).toThrow('riskPct');
    expect(() => parseAccountSettings({ ...valid, pauseFrom: 23 * 60 })).toThrow('pauseFrom');
    expect(() => parseAccountSettings({ ...valid, pauseTo: 7 * 60 })).toThrow('pauseTo');
    expect(() => parseAccountSettings({ ...valid, spreadRatio: 4 })).toThrow('spreadRatio');
    expect(() => parseAccountSettings({ ...valid, spreadWindow: 20 })).toThrow('spreadWindow');
    expect(() => parseAccountSettings({ ...valid, riskPct: undefined })).toThrow('riskPct');
  });

  it('reads the pairs turned off: a list of unique names', () => {
    expect(parseAccountSettings({ ...valid, pairsOff: ['EURGBP', 'GBPCAD'] }).pairsOff).toEqual(['EURGBP', 'GBPCAD']);
    expect(() => parseAccountSettings({ ...valid, pairsOff: undefined })).toThrow('pairsOff');
    expect(() => parseAccountSettings({ ...valid, pairsOff: ['EURGBP', 'EURGBP'] })).toThrow('pairsOff');
    expect(() => parseAccountSettings({ ...valid, pairsOff: [''] })).toThrow('pairsOff');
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
    expect(settingsText({ ...valid, fromHour: 8 })).toBe('On · From 08:00 · Target 2R · Risk 0.5% · Pause 22:45–02:00 · Spread 2×/10m · spread saving on · All pairs');
    expect(settingsText({ ...valid, on: false, target: 0, spreadSaving: false, riskPct: 1, spreadRatio: 0 })).toBe('Off · From 23:00 · Target Off · Risk 1% · Pause 22:45–02:00 · Spread off · spread saving off · All pairs');
    expect(settingsText({ ...valid, pairsOff: ['EURGBP', 'GBPCAD'] })).toMatch(/ · Pairs off: EURGBP, GBPCAD$/);
  });
});
