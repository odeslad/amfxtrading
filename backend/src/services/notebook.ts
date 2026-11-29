import { db } from '../db/client';
import { BadRequest } from '../middleware/errors';
import { previewOf } from './notebook-preview';

// Spec 065: daily notebook. A note's day is the calendar date the user picked (DATE, no time zone).
// Trade times are broker time stored as UTC, so "a trade of a day" compares them against that date in UTC.

export const TEXT_MAX = 20_000;
export const TICKETS_MAX = 50;
export const PREVIEW_LENGTH = 200;
export const SUMMARY_RANGE_MAX_DAYS = 62;
export const TRADE_RANGE_MAX_DAYS = 31;
export const TRADES_LIMIT = 200;

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export interface NoteInput {
  text: string;
  tickets: number[];
}

export interface NoteSummary {
  day: string;
  text: string;
  preview: string;
  tradeCount: number;
  screenshotCount: number;
}

export interface NotebookTrade {
  ticket: number;
  broker: string;
  symbol: string;
  type: number;
  lots: number;
  openTime: Date;
  closeTime: Date;
  result: number;
}

export interface NoteScreenshot {
  id: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
}

export interface Note {
  day: string;
  text: string;
  updatedAt: Date;
  trades: NotebookTrade[];
  screenshots: NoteScreenshot[];
}

export function parseDay(raw: unknown, key: string): Date {
  if (typeof raw !== 'string' || !DAY_RE.test(raw)) throw new BadRequest(`${key} must be a date YYYY-MM-DD`);
  const date = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || formatDay(date) !== raw) throw new BadRequest(`${key} is not a valid date`);
  return date;
}

export const formatDay = (date: Date): string => date.toISOString().slice(0, 10);

export function parseRange(fromRaw: unknown, toRaw: unknown, maxDays: number): { from: Date; to: Date } {
  const from = parseDay(fromRaw, 'from');
  const to = parseDay(toRaw, 'to');
  if (to < from) throw new BadRequest('to must not be before from');
  if ((to.getTime() - from.getTime()) / DAY_MS + 1 > maxDays) throw new BadRequest(`the range must have at most ${maxDays} days`);
  return { from, to };
}

export function parseNoteInput(body: Record<string, unknown>): NoteInput {
  const text = body['text'];
  if (typeof text !== 'string') throw new BadRequest('text must be a string');
  if (text.length > TEXT_MAX) throw new BadRequest(`text must have at most ${TEXT_MAX} characters`);
  const tickets = body['tickets'];
  if (!Array.isArray(tickets)) throw new BadRequest('tickets must be an array');
  if (tickets.some(t => typeof t !== 'number' || !Number.isInteger(t) || t < 1)) throw new BadRequest('tickets must be positive integers');
  const unique = [...new Set(tickets as number[])];
  if (unique.length > TICKETS_MAX) throw new BadRequest(`at most ${TICKETS_MAX} tickets`);
  return { text, tickets: unique };
}

export const isBlank = (input: NoteInput): boolean => input.text.trim() === '' && input.tickets.length === 0;

interface TradeRow {
  ticket: number;
  broker: string;
  symbol: string;
  type: number;
  lots: number;
  openTime: Date;
  closeTime: Date;
  profit: number;
  swap: number;
  commission: number;
}

const tradeSelect = {
  ticket: true, broker: true, symbol: true, type: true, lots: true,
  openTime: true, closeTime: true, profit: true, swap: true, commission: true,
} as const;

const toTrade = (t: TradeRow): NotebookTrade => ({
  ticket: t.ticket, broker: t.broker, symbol: t.symbol, type: t.type, lots: t.lots,
  openTime: t.openTime, closeTime: t.closeTime, result: t.profit + t.swap + t.commission,
});

export async function listSummaries(userId: number, from: Date, to: Date): Promise<NoteSummary[]> {
  const notes = await db.notebookNote.findMany({
    where: { userId, day: { gte: from, lte: to } },
    orderBy: { day: 'asc' },
    select: { day: true, text: true, _count: { select: { trades: true, screenshots: true } } },
  });
  return notes.map(n => ({
    day: formatDay(n.day),
    text: n.text,
    preview: previewOf(n.text, PREVIEW_LENGTH),
    tradeCount: n._count.trades,
    screenshotCount: n._count.screenshots,
  }));
}

export async function getNote(userId: number, day: Date): Promise<Note | null> {
  const note = await db.notebookNote.findUnique({
    where: { userId_day: { userId, day } },
    select: {
      day: true, text: true, updatedAt: true,
      trades: { select: { trade: { select: tradeSelect } }, orderBy: { createdAt: 'asc' } },
      screenshots: { select: { id: true, originalName: true, mimeType: true, sizeBytes: true, createdAt: true }, orderBy: { id: 'asc' } },
    },
  });
  if (!note) return null;
  return {
    day: formatDay(note.day),
    text: note.text,
    updatedAt: note.updatedAt,
    trades: note.trades.map(l => toTrade(l.trade)).sort((a, b) => a.openTime.getTime() - b.openTime.getTime()),
    screenshots: note.screenshots,
  };
}

// Saves the text and the linked trades; a note left with nothing in it (no screenshots either) is deleted.
export async function saveNote(userId: number, day: Date, input: NoteInput): Promise<Note | null> {
  if (input.tickets.length > 0) {
    const known = await db.trade.count({ where: { ticket: { in: input.tickets } } });
    if (known !== input.tickets.length) throw new BadRequest('tickets contain a trade that does not exist');
  }

  await db.$transaction(async (tx) => {
    const existing = await tx.notebookNote.findUnique({
      where: { userId_day: { userId, day } },
      select: { id: true, _count: { select: { screenshots: true } } },
    });
    if (isBlank(input) && (existing?._count.screenshots ?? 0) === 0) {
      if (existing) await tx.notebookNote.delete({ where: { id: existing.id } });
      return;
    }
    const note = await tx.notebookNote.upsert({
      where: { userId_day: { userId, day } },
      create: { userId, day, text: input.text },
      update: { text: input.text },
      select: { id: true },
    });
    await tx.notebookNoteTrade.deleteMany({ where: { noteId: note.id, ticket: { notIn: input.tickets } } });
    await tx.notebookNoteTrade.createMany({ data: input.tickets.map(ticket => ({ noteId: note.id, ticket })), skipDuplicates: true });
  });

  return getNote(userId, day);
}

export async function listTrades(from: Date, to: Date, query: string | undefined): Promise<NotebookTrade[]> {
  const end = new Date(to.getTime() + DAY_MS);
  const text = query?.trim();
  const trades = await db.trade.findMany({
    where: {
      OR: [{ openTime: { gte: from, lt: end } }, { closeTime: { gte: from, lt: end } }],
      ...(text ? { AND: [{ OR: [{ broker: { contains: text, mode: 'insensitive' } }, { symbol: { contains: text, mode: 'insensitive' } }] }] } : {}),
    },
    orderBy: [{ openTime: 'asc' }, { ticket: 'asc' }],
    take: TRADES_LIMIT,
    select: tradeSelect,
  });
  return trades.map(toTrade);
}
