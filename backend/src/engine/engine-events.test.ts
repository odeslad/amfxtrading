import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  engineEvent: {
    create: vi.fn(),
    findMany: vi.fn(),
    deleteMany: vi.fn(),
  },
}));
vi.mock('../db/client', () => ({ db }));

import { listEngineEvents, onEngineEvent, pruneEngineEvents, recordEngineEvent } from './engine-events';

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('recordEngineEvent', () => {
  it('logs the line, stores the row and hands it to the listener', async () => {
    const row = { id: 1, at: new Date(), broker: 'demo', symbol: 'EURUSD', crossAt: null, direction: 'buy', action: 'open', detail: 'Buy 0.5 lots' };
    db.engineEvent.create.mockResolvedValue(row);
    const listener = vi.fn();
    onEngineEvent(listener);
    await recordEngineEvent({ broker: 'demo', symbol: 'EURUSD', direction: 'buy', action: 'open', detail: 'Buy 0.5 lots' });
    expect(console.log).toHaveBeenCalledWith('[ENGINE] demo EURUSD open Buy 0.5 lots');
    expect(db.engineEvent.create).toHaveBeenCalledWith({ data: expect.objectContaining({ broker: 'demo', action: 'open', crossAt: null }) });
    expect(listener).toHaveBeenCalledWith(row);
  });

  it('never throws when the row cannot be stored', async () => {
    db.engineEvent.create.mockRejectedValue(new Error('down'));
    await expect(recordEngineEvent({ action: 'settings', detail: 'On' })).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalled();
  });
});

describe('listEngineEvents', () => {
  it('filters by broker and pages back from an id, newest first', async () => {
    db.engineEvent.findMany.mockResolvedValue([]);
    await listEngineEvents({ broker: 'demo', before: 40, limit: 50 });
    expect(db.engineEvent.findMany).toHaveBeenCalledWith({ where: { broker: 'demo', id: { lt: 40 } }, orderBy: { id: 'desc' }, take: 50 });
    await listEngineEvents({ limit: 10 });
    expect(db.engineEvent.findMany).toHaveBeenLastCalledWith({ where: {}, orderBy: { id: 'desc' }, take: 10 });
  });
});

describe('pruneEngineEvents', () => {
  it('deletes what is older than 30 days', async () => {
    db.engineEvent.deleteMany.mockResolvedValue({ count: 3 });
    const now = Date.UTC(2026, 11, 31);
    await expect(pruneEngineEvents(now)).resolves.toBe(3);
    expect(db.engineEvent.deleteMany).toHaveBeenCalledWith({ where: { at: { lt: new Date(now - 30 * 86_400_000) } } });
  });
});
