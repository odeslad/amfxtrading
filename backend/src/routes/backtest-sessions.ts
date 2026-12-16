import express, { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { db } from '../db/client';
import type { AuthRequest } from '../middleware/requireAuth';
import { asyncRoute } from '../middleware/asyncRoute';
import { BadRequest, Conflict, NotFound } from '../middleware/errors';
import { bodyRecord, intParam, integer, nonEmptyString } from '../middleware/parse';

// Spec 110: saved backtest sessions per user. The session travels whole as JSON (setup, book
// with its undo log, drawings); the backend keeps it and reads only what the list shows.

export const NAME_MAX = 60;
export const MAX_SESSIONS = 100;
export const BODY_LIMIT = '2mb';
const SYMBOL_RE = /^[A-Z0-9._-]{1,20}$/;
const BROKER_MAX = 60;

export interface SessionInput {
  broker: string;
  symbol: string;
  instant: number;
  closedCount: number;
  totalR: number;
  data: Prisma.InputJsonObject;
}

export function parseName(value: unknown): string {
  const name = nonEmptyString(value, 'name').trim();
  if (name.length === 0 || name.length > NAME_MAX) throw new BadRequest(`name must have 1 to ${NAME_MAX} characters`);
  return name;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// The broker is not checked against brokers.json: a session can be of a broker that still has
// candles and is no longer connected.
export function parseSession(body: unknown): SessionInput {
  const raw = bodyRecord(body);
  const broker = nonEmptyString(raw['broker'], 'broker').trim();
  if (broker.length === 0 || broker.length > BROKER_MAX) throw new BadRequest('broker is not valid');
  const symbol = nonEmptyString(raw['symbol'], 'symbol').trim().toUpperCase();
  if (!SYMBOL_RE.test(symbol)) throw new BadRequest('symbol is not valid');
  const instant = integer(raw['instant'], 'instant', { min: 1 });

  const data = raw['data'];
  if (!isRecord(data)) throw new BadRequest('data must be an object');
  const book = data['book'];
  const state = isRecord(book) ? book['state'] : undefined;
  if (!isRecord(book) || !isRecord(state) || !Array.isArray(book['log'])) throw new BadRequest('data.book is not a book');
  for (const list of ['open', 'pending', 'closed', 'ties']) {
    if (!Array.isArray(state[list])) throw new BadRequest(`data.book.state.${list} must be an array`);
  }
  const closed = state['closed'] as unknown[];
  const totalR = closed.reduce<number>((sum, trade) => {
    const r = isRecord(trade) ? trade['r'] : undefined;
    return typeof r === 'number' && Number.isFinite(r) ? sum + r : sum;
  }, 0);

  return { broker, symbol, instant, closedCount: closed.length, totalR, data: data as Prisma.InputJsonObject };
}

interface SummaryRow {
  id: number;
  name: string;
  broker: string;
  symbol: string;
  instant: number;
  closedCount: number;
  totalR: number;
  updatedAt: Date;
}

const SUMMARY = { id: true, name: true, broker: true, symbol: true, instant: true, closedCount: true, totalR: true, updatedAt: true } as const;

const toSummary = (r: SummaryRow) => ({
  id: r.id, name: r.name, broker: r.broker, symbol: r.symbol, instant: r.instant,
  closedCount: r.closedCount, totalR: r.totalR, updatedAt: r.updatedAt.toISOString(),
});

const idOf = (raw: string | undefined): number => {
  const id = intParam(raw, 'id', { min: 1 });
  if (id === undefined) throw new BadRequest('id is required');
  return id;
};

async function assertOwned(userId: number, id: number): Promise<void> {
  const row = await db.backtestSession.findFirst({ where: { id, userId }, select: { id: true } });
  if (!row) throw new NotFound('session not found');
}

async function assertNameFree(userId: number, name: string, exceptId?: number): Promise<void> {
  const taken = await db.backtestSession.findFirst({
    where: { userId, name: { equals: name, mode: 'insensitive' }, ...(exceptId === undefined ? {} : { NOT: { id: exceptId } }) },
    select: { id: true },
  });
  if (taken) throw new Conflict('a session with that name already exists');
}

const router = Router();
router.use(express.json({ limit: BODY_LIMIT }));

router.get('/', asyncRoute<AuthRequest>(async (req, res) => {
  const rows = await db.backtestSession.findMany({ where: { userId: req.userId! }, select: SUMMARY, orderBy: { updatedAt: 'desc' } });
  res.json(rows.map(toSummary));
}));

router.get('/:id', asyncRoute<AuthRequest>(async (req, res) => {
  const row = await db.backtestSession.findFirst({ where: { id: idOf(req.params['id']), userId: req.userId! }, select: { ...SUMMARY, data: true } });
  if (!row) throw new NotFound('session not found');
  res.json({ ...toSummary(row), data: row.data });
}));

router.post('/', asyncRoute<AuthRequest>(async (req, res) => {
  const userId = req.userId!;
  const name = parseName(bodyRecord(req.body)['name']);
  const session = parseSession(req.body);
  if (await db.backtestSession.count({ where: { userId } }) >= MAX_SESSIONS) {
    throw new Conflict(`at most ${MAX_SESSIONS} sessions: delete one first`);
  }
  await assertNameFree(userId, name);
  const row = await db.backtestSession.create({ data: { userId, name, ...session }, select: SUMMARY });
  res.status(201).json(toSummary(row));
}));

router.put('/:id', asyncRoute<AuthRequest>(async (req, res) => {
  const id = idOf(req.params['id']);
  const session = parseSession(req.body);
  await assertOwned(req.userId!, id);
  const row = await db.backtestSession.update({ where: { id }, data: session, select: SUMMARY });
  res.json(toSummary(row));
}));

router.patch('/:id', asyncRoute<AuthRequest>(async (req, res) => {
  const userId = req.userId!;
  const id = idOf(req.params['id']);
  const name = parseName(bodyRecord(req.body)['name']);
  await assertOwned(userId, id);
  await assertNameFree(userId, name, id);
  const row = await db.backtestSession.update({ where: { id }, data: { name }, select: SUMMARY });
  res.json(toSummary(row));
}));

router.delete('/:id', asyncRoute<AuthRequest>(async (req, res) => {
  const id = idOf(req.params['id']);
  await assertOwned(req.userId!, id);
  await db.backtestSession.delete({ where: { id } });
  res.status(204).end();
}));

export default router;
