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
const watchlist = vi.hoisted(() => ({ applyPeriods: vi.fn(), recompute: vi.fn(async () => {}) }));
vi.mock('../watchlist/watchlist', () => ({ applyPeriods: watchlist.applyPeriods }));
vi.mock('../watchlist/watchlist-store', () => ({ recompute: watchlist.recompute, recomputeStatus: () => null }));

import { afterSettingsChange, checkEmaGap, checkPeriods, parseStrategySettings, parseVariant, setSwingRecompute } from './strategies';
import { DEFAULT_PERIODS } from '../watchlist/periods';
import { parseAccountExecution } from './engine';
import { deleteVariant, SWING_DEFAULTS } from '../strategies/store';
import { STRATEGY_DEFAULTS } from '../strategies/account-settings';
import { strategyOf } from '../strategies/catalog';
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

describe('the stop placement in the settings (spec 106)', () => {
  const base = { pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10 };

  it('reads candle or ema when sent, leaves it out otherwise', () => {
    expect(parseStrategySettings({ ...base, stopPlacement: 'ema' })).toEqual({ ...base, stopPlacement: 'ema' });
    expect(parseStrategySettings(base)).not.toHaveProperty('stopPlacement');
    for (const bad of ['atr', '', 1, null]) expect(() => parseStrategySettings({ ...base, stopPlacement: bad })).toThrow(BadRequest);
  });

  it('names the placement in the swing legend', () => {
    const legend = (stopPlacement: 'candle' | 'ema') => strategyOf('swing')!.legend({ ...SWING_DEFAULTS, stopPlacement }).find(line => line.startsWith('Stop'));
    expect(legend('candle')).toBe("Stop: the low or high of the H1 candles around EMA 20's last valley or peak (1R)");
    expect(legend('ema')).toBe('Stop: H1 EMA 20 at its last valley or peak before the cross (1R)');
  });
});

describe('the EMA gap in the settings (spec 107)', () => {
  const base = { pauseFrom: 1365, pauseTo: 60, spreadRatio: 2, spreadWindow: 10 };

  it('reads a limit or null when sent, leaves it out otherwise', () => {
    expect(parseStrategySettings({ ...base, emaGapMin: 1.5, emaGapMax: null })).toEqual({ ...base, emaGapMin: 1.5, emaGapMax: null });
    expect(parseStrategySettings({ ...base, emaGapMax: 500 })).toEqual({ ...base, emaGapMax: 500 });
    expect(parseStrategySettings(base)).not.toHaveProperty('emaGapMin');
  });

  it('rejects 0, a negative, more than 500, two decimals and a text', () => {
    for (const bad of [0, -1, 500.1, 1.25, '2', NaN]) expect(() => parseStrategySettings({ ...base, emaGapMin: bad })).toThrow(BadRequest);
  });

  it('rejects a Max below Min, not an equal one nor a single limit', () => {
    expect(() => checkEmaGap({ emaGapMin: 5, emaGapMax: 4.9 })).toThrow(BadRequest);
    expect(() => checkEmaGap({ emaGapMin: 5, emaGapMax: 5 })).not.toThrow();
    expect(() => checkEmaGap({ emaGapMin: 5, emaGapMax: null })).not.toThrow();
    expect(() => checkEmaGap({ emaGapMin: null, emaGapMax: 1 })).not.toThrow();
  });

  it('names the limits in the swing legend, after the signal', () => {
    const legend = (emaGapMin: number | null, emaGapMax: number | null) => strategyOf('swing')!.legend({ ...SWING_DEFAULTS, emaGapMin, emaGapMax });
    expect(legend(1, 20)[2]).toBe('EMA gap: 1 to 20 pips between the H1 EMAs before the cross');
    expect(legend(1, null)[2]).toBe('EMA gap: at least 1 pip between the H1 EMAs before the cross');
    expect(legend(null, 20)[2]).toBe('EMA gap: at most 20 pips between the H1 EMAs before the cross');
    expect(legend(null, null).some(line => line.startsWith('EMA gap'))).toBe(false);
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

describe('afterSettingsChange (spec 099)', () => {
  const swingRecompute = vi.fn();
  setSwingRecompute(swingRecompute);

  it('never touches the day trading watchlist on a swing change', () => {
    afterSettingsChange('swing', SWING_DEFAULTS, { ...SWING_DEFAULTS, h1Fast: 10, tpWithStrong: 3 });
    expect(watchlist.applyPeriods).not.toHaveBeenCalled();
    expect(watchlist.recompute).not.toHaveBeenCalled();
    expect(swingRecompute).toHaveBeenCalledTimes(1);
  });

  it('replays swing when the stop placement changes (spec 106)', () => {
    swingRecompute.mockClear();
    afterSettingsChange('swing', SWING_DEFAULTS, { ...SWING_DEFAULTS, stopPlacement: 'ema' });
    expect(swingRecompute).toHaveBeenCalledTimes(1);
  });

  it('replays swing when an EMA gap limit changes (spec 107)', () => {
    swingRecompute.mockClear();
    afterSettingsChange('swing', SWING_DEFAULTS, { ...SWING_DEFAULTS, emaGapMin: 2 });
    afterSettingsChange('swing', { ...SWING_DEFAULTS, emaGapMax: 20 }, SWING_DEFAULTS);
    expect(swingRecompute).toHaveBeenCalledTimes(2);
  });

  it('replays swing only when its EMAs or TPs change', () => {
    swingRecompute.mockClear();
    afterSettingsChange('swing', SWING_DEFAULTS, { ...SWING_DEFAULTS, spreadRatio: SWING_DEFAULTS.spreadRatio + 1 });
    expect(swingRecompute).not.toHaveBeenCalled();
  });

  it('rebuilds the day trading watchlist on its own period change', () => {
    afterSettingsChange('day-trading', STRATEGY_DEFAULTS, { ...STRATEGY_DEFAULTS, h1Fast: 20 });
    expect(watchlist.applyPeriods).toHaveBeenCalledWith(expect.objectContaining({ h1Fast: 20 }));
    expect(watchlist.recompute).toHaveBeenCalledTimes(1);
    expect(swingRecompute).not.toHaveBeenCalled();
  });
});

describe('the swing catalog entry (spec 099)', () => {
  it('is listed (spec 100), with H1 20/50 defaults and the TPs off', () => {
    expect(strategyOf('swing')?.listed).toBe(true);
    expect(SWING_DEFAULTS).toMatchObject({ h1Fast: 20, h1Slow: 50, d1Fast: 50, d1Slow: 200, tpWithStrong: 0, tpWithNormal: 0 });
  });
});
