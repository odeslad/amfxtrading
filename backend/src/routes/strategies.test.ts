import { describe, it, expect, vi } from 'vitest';

const found = vi.hoisted(() => ({ variant: null as null | { id: number; accounts: { broker: string }[] } }));

vi.mock('../db/client', () => ({
  db: {
    strategyVariant: {
      findFirst: vi.fn(async () => found.variant),
      delete: vi.fn(async () => ({})),
    },
  },
}));
vi.mock('../config', () => ({ config: { brokers: [] } }));

import { checkPeriods, parseStrategySettings, parseVariant } from './strategies';
import { DEFAULT_PERIODS } from '../watchlist/periods';
import { parseAccountExecution } from './engine';
import { deleteVariant } from '../strategies/store';
import { BadRequest } from '../middleware/errors';

const variant = (over: Record<string, unknown> = {}) => ({ name: ' Main ', fromHour: 9, target: 1.5, pairs: ['EURUSD', 'AUDCAD'], ...over });

describe('parseVariant (spec 092)', () => {
  it('reads a valid variant, trimming its name', () => {
    expect(parseVariant(variant())).toEqual({ name: 'Main', fromHour: 9, pairs: ['AUDCAD', 'EURUSD'] });
  });

  it('rejects a bad name, hour, target or pairs', () => {
    expect(() => parseVariant(variant({ name: '  ' }))).toThrow(BadRequest);
    expect(() => parseVariant(variant({ name: 'x'.repeat(41) }))).toThrow(BadRequest);
    expect(() => parseVariant(variant({ fromHour: 24 }))).toThrow(BadRequest);
    expect(() => parseVariant(variant({ pairs: [] }))).toThrow(BadRequest);
    expect(() => parseVariant(variant({ pairs: { demo: ['AUDCAD'] } }))).toThrow(BadRequest);
    expect(() => parseVariant(variant({ pairs: ['XAUUSD'] }))).toThrow(BadRequest);
    expect(() => parseVariant(variant({ pairs: ['EURUSD', 'EURUSD'] }))).toThrow(BadRequest);
  });
});

describe('parseStrategySettings (spec 092)', () => {
  it('accepts the option values and rejects others', () => {
    expect(parseStrategySettings({ pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10 })).toEqual({ pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10 });
    expect(() => parseStrategySettings({ pauseFrom: 1, pauseTo: 60, spreadRatio: 2, spreadWindow: 10 })).toThrow(BadRequest);
  });

  it('reads the four TPs when sent (spec 095), and rejects a value off the options', () => {
    const base = { pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10 };
    expect(parseStrategySettings({ ...base, tpWithStrong: 3, tpCounterStrong: 0 })).toEqual({ ...base, tpWithStrong: 3, tpCounterStrong: 0 });
    expect(() => parseStrategySettings({ ...base, tpWithNormal: 2.5 })).toThrow(BadRequest);
  });
});

describe('EMA periods in the settings (spec 097)', () => {
  const base = { pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10 };

  it('reads the periods when sent, each an integer 2–500', () => {
    expect(parseStrategySettings({ ...base, h1Fast: 20, m5Slow: 30 })).toEqual({ ...base, h1Fast: 20, m5Slow: 30 });
    expect(parseStrategySettings(base)).toEqual(base);
    for (const bad of [1, 501, 12.5, '24']) expect(() => parseStrategySettings({ ...base, h1Fast: bad })).toThrow(BadRequest);
  });

  it('needs each fast EMA below its slow one', () => {
    expect(() => checkPeriods(DEFAULT_PERIODS)).not.toThrow();
    expect(() => checkPeriods({ ...DEFAULT_PERIODS, m5Fast: 30 })).toThrow('M5: the fast EMA must be below the slow one');
    expect(() => checkPeriods({ ...DEFAULT_PERIODS, d1Fast: 200 })).toThrow('D1');
  });
});

describe('parseAccountExecution (spec 092)', () => {
  it('needs on, a variant id, a risk option and spread saving', () => {
    expect(parseAccountExecution({ on: true, variantId: 2, riskPct: 0.5, spreadSaving: false })).toEqual({ on: true, variantId: 2, riskPct: 0.5, spreadSaving: false });
    expect(() => parseAccountExecution({ on: true, variantId: 0, riskPct: 0.5, spreadSaving: false })).toThrow(BadRequest);
    expect(() => parseAccountExecution({ on: true, variantId: 2, riskPct: 7, spreadSaving: false })).toThrow(BadRequest);
  });
});

describe('deleteVariant (spec 092)', () => {
  it('refuses a variant an engine account trades, and reports a missing one', async () => {
    found.variant = { id: 2, accounts: [{ broker: 'demo' }] };
    expect(await deleteVariant('day-trading', 2)).toBe('in use');
    found.variant = null;
    expect(await deleteVariant('day-trading', 9)).toBe('missing');
    found.variant = { id: 3, accounts: [] };
    expect(await deleteVariant('day-trading', 3)).toBe('ok');
  });
});
