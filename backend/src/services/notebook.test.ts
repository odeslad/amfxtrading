import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = vi.hoisted(() => ({
  trade: { count: vi.fn(), findMany: vi.fn() },
  notebookNote: { findMany: vi.fn(), findUnique: vi.fn(), upsert: vi.fn(), delete: vi.fn() },
  notebookNoteTrade: { deleteMany: vi.fn(), createMany: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock('../db/client', () => ({ db }));

import { getNote, listSummaries, parseDay, parseNoteInput, parseRange, saveNote } from './notebook';
import { BadRequest } from '../middleware/errors';

const day = new Date('2026-11-27T00:00:00Z');

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation(async (fn: (tx: typeof db) => Promise<unknown>) => fn(db));
  db.notebookNote.upsert.mockResolvedValue({ id: 7 });
});

describe('parseDay', () => {
  it('reads a calendar date as UTC midnight', () => {
    expect(parseDay('2026-11-27', 'day')).toEqual(day);
    expect(parseDay('2028-02-29', 'day').toISOString()).toBe('2028-02-29T00:00:00.000Z');
  });

  it('rejects other shapes and impossible dates', () => {
    for (const raw of ['2026-11-31', '2026-02-29', '27-11-2026', '2026-11-27T10:00', '', undefined, 20261127]) {
      expect(() => parseDay(raw, 'day')).toThrow(BadRequest);
    }
  });
});

describe('parseRange', () => {
  it('accepts a range up to the limit, both ends included', () => {
    expect(parseRange('2026-11-01', '2026-11-30', 30)).toEqual({ from: new Date('2026-11-01T00:00:00Z'), to: new Date('2026-11-30T00:00:00Z') });
    expect(parseRange('2026-11-27', '2026-11-27', 1).from).toEqual(day);
  });

  it('rejects a reversed range and one over the limit', () => {
    expect(() => parseRange('2026-11-02', '2026-11-01', 62)).toThrow(BadRequest);
    expect(() => parseRange('2026-11-01', '2026-11-30', 29)).toThrow(BadRequest);
    expect(() => parseRange(undefined, '2026-11-30', 62)).toThrow(BadRequest);
  });
});

describe('parseNoteInput', () => {
  it('reads text and unique tickets', () => {
    expect(parseNoteInput({ text: 'hi', tickets: [5, 5, 9] })).toEqual({ text: 'hi', tickets: [5, 9] });
  });

  it('rejects bad text, bad tickets and too many tickets', () => {
    expect(() => parseNoteInput({ text: 1, tickets: [] })).toThrow(BadRequest);
    expect(() => parseNoteInput({ text: 'x'.repeat(20_001), tickets: [] })).toThrow(BadRequest);
    expect(() => parseNoteInput({ text: '', tickets: 'x' })).toThrow(BadRequest);
    expect(() => parseNoteInput({ text: '', tickets: [1.5] })).toThrow(BadRequest);
    expect(() => parseNoteInput({ text: '', tickets: [0] })).toThrow(BadRequest);
    expect(() => parseNoteInput({ text: '', tickets: Array.from({ length: 51 }, (_, i) => i + 1) })).toThrow(BadRequest);
  });
});

describe('saveNote', () => {
  it('rejects a ticket that is not a stored trade', async () => {
    db.trade.count.mockResolvedValue(1);
    await expect(saveNote(1, day, { text: 'x', tickets: [1, 2] })).rejects.toThrow(BadRequest);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('upserts the one note of the user and day and replaces its links', async () => {
    db.trade.count.mockResolvedValue(2);
    db.notebookNote.findUnique.mockResolvedValue(null);
    await saveNote(1, day, { text: 'plan', tickets: [3, 4] });
    expect(db.notebookNote.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId_day: { userId: 1, day } },
      create: { userId: 1, day, text: 'plan' },
    }));
    expect(db.notebookNoteTrade.deleteMany).toHaveBeenCalledWith({ where: { noteId: 7, ticket: { notIn: [3, 4] } } });
    expect(db.notebookNoteTrade.createMany).toHaveBeenCalledWith({ data: [{ noteId: 7, ticket: 3 }, { noteId: 7, ticket: 4 }], skipDuplicates: true });
  });

  it('deletes a note left empty with no screenshots and returns nothing', async () => {
    db.notebookNote.findUnique.mockResolvedValueOnce({ id: 7, _count: { screenshots: 0 } }).mockResolvedValueOnce(null);
    expect(await saveNote(1, day, { text: '  \n', tickets: [] })).toBeNull();
    expect(db.notebookNote.delete).toHaveBeenCalledWith({ where: { id: 7 } });
    expect(db.notebookNote.upsert).not.toHaveBeenCalled();
  });

  it('keeps an empty note that still has screenshots', async () => {
    db.notebookNote.findUnique.mockResolvedValueOnce({ id: 7, _count: { screenshots: 2 } }).mockResolvedValueOnce(null);
    await saveNote(1, day, { text: '', tickets: [] });
    expect(db.notebookNote.delete).not.toHaveBeenCalled();
    expect(db.notebookNote.upsert).toHaveBeenCalled();
  });
});

describe('reads are scoped to the user', () => {
  it('lists summaries of the user only, with a preview and counts', async () => {
    db.notebookNote.findMany.mockResolvedValue([{ day, text: 'a'.repeat(300), _count: { trades: 2, screenshots: 1 } }]);
    const from = new Date('2026-11-01T00:00:00Z');
    expect(await listSummaries(5, from, day)).toEqual([{ day: '2026-11-27', text: 'a'.repeat(300), preview: 'a'.repeat(200), tradeCount: 2, screenshotCount: 1 }]);
    expect(db.notebookNote.findMany.mock.calls[0]?.[0]?.where).toEqual({ userId: 5, day: { gte: from, lte: day } });
  });

  it('looks a note up by the user and day, and gives the trade result with swap and commission', async () => {
    db.notebookNote.findUnique.mockResolvedValue({
      day, text: 't', updatedAt: day, screenshots: [],
      trades: [{ trade: { ticket: 1, broker: 'demo', symbol: 'EURUSD', type: 0, lots: 1, openTime: day, closeTime: day, profit: 10, swap: -1, commission: -2 } }],
    });
    const note = await getNote(5, day);
    expect(db.notebookNote.findUnique.mock.calls[0]?.[0]?.where).toEqual({ userId_day: { userId: 5, day } });
    expect(note?.trades[0]?.result).toBe(7);
  });
});
