import { describe, expect, it, vi } from 'vitest';

vi.mock('../config', () => ({ config: { brokers: [] } }));
vi.mock('../db/client', () => ({ db: {} }));

import { parseEngineSettings } from './engine';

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
