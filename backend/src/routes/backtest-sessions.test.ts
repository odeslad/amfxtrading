import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';

interface Row {
  id: number;
  userId: number;
  name: string;
  broker: string;
  symbol: string;
  instant: number;
  closedCount: number;
  totalR: number;
  data: unknown;
  updatedAt: Date;
}

interface Where {
  id?: number;
  userId?: number;
  name?: { equals: string };
  NOT?: { id: number };
}

const store = vi.hoisted(() => ({ rows: [] as Row[], nextId: 1 }));

const matches = (row: Row, where: Where): boolean =>
  (where.id === undefined || row.id === where.id)
  && (where.userId === undefined || row.userId === where.userId)
  && (where.name === undefined || row.name.toLowerCase() === where.name.equals.toLowerCase())
  && (where.NOT === undefined || row.id !== where.NOT.id);

vi.mock('../db/client', () => ({
  db: {
    backtestSession: {
      findMany: async ({ where }: { where: Where }) => store.rows.filter(r => matches(r, where)),
      findFirst: async ({ where }: { where: Where }) => store.rows.find(r => matches(r, where)) ?? null,
      count: async ({ where }: { where: Where }) => store.rows.filter(r => matches(r, where)).length,
      create: async ({ data }: { data: Omit<Row, 'id' | 'updatedAt'> }) => {
        const row = { ...data, id: store.nextId++, updatedAt: new Date() };
        store.rows.push(row);
        return row;
      },
      update: async ({ where, data }: { where: { id: number }; data: Partial<Row> }) => {
        const row = store.rows.find(r => r.id === where.id)!;
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      },
      delete: async ({ where }: { where: { id: number } }) => {
        store.rows = store.rows.filter(r => r.id !== where.id);
      },
    },
  },
}));

import router, { MAX_SESSIONS, parseName, parseSession } from './backtest-sessions';
import { BadRequest, errorHandler } from '../middleware/errors';

const book = (closed: unknown[] = []) => ({ state: { open: [], pending: [], closed, ties: [], nextId: 1 }, log: [] });
const session = (over: Record<string, unknown> = {}) => ({
  broker: 'darwinex', symbol: 'eurusd', instant: 1_780_000_000, data: { version: 1, book: book() }, ...over,
});

describe('parseSession', () => {
  it('reads a session and computes the count and the total in R', () => {
    const parsed = parseSession(session({ data: { book: book([{ r: 2 }, { r: -1 }, { r: 'x' }]) } }));
    expect(parsed).toMatchObject({ broker: 'darwinex', symbol: 'EURUSD', instant: 1_780_000_000, closedCount: 3, totalR: 1 });
  });

  it('rejects a bad broker, a bad symbol and a bad instant', () => {
    expect(() => parseSession(session({ broker: '  ' }))).toThrow(BadRequest);
    expect(() => parseSession(session({ broker: 'x'.repeat(61) }))).toThrow(BadRequest);
    expect(parseSession(session({ broker: 'a broker no longer connected' })).broker).toBe('a broker no longer connected');
    expect(() => parseSession(session({ symbol: 'EUR USD' }))).toThrow(BadRequest);
    expect(() => parseSession(session({ instant: 0 }))).toThrow(BadRequest);
    expect(() => parseSession(session({ instant: '1' }))).toThrow(BadRequest);
  });

  it('rejects data that is not a book', () => {
    expect(() => parseSession(session({ data: [] }))).toThrow(BadRequest);
    expect(() => parseSession(session({ data: {} }))).toThrow(BadRequest);
    expect(() => parseSession(session({ data: { book: { state: { open: [], pending: [], closed: {}, ties: [] }, log: [] } } }))).toThrow(BadRequest);
    expect(() => parseSession(session({ data: { book: { state: book().state } } }))).toThrow(BadRequest);
  });
});

describe('parseName', () => {
  it('trims and limits the name', () => {
    expect(parseName('  London  ')).toBe('London');
    expect(() => parseName('   ')).toThrow(BadRequest);
    expect(() => parseName('x'.repeat(61))).toThrow(BadRequest);
    expect(() => parseName(3)).toThrow(BadRequest);
  });
});

describe('routes', () => {
  let server: Server;
  let base = '';
  let userId = 1;

  beforeAll(async () => {
    const app = express();
    app.use((req, _res, next) => { (req as express.Request & { userId?: number }).userId = userId; next(); });
    app.use('/backtest-sessions', router);
    app.use(errorHandler);
    server = app.listen(0);
    await new Promise(resolve => server.once('listening', resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/backtest-sessions`;
  });
  afterAll(() => { server.close(); });
  beforeEach(() => { store.rows = []; store.nextId = 1; userId = 1; });

  const send = (method: string, path: string, body?: unknown) => fetch(base + path, {
    method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body),
  });

  it('creates, lists without data, reads, replaces, renames and deletes', async () => {
    const created = await send('POST', '', { name: 'London', ...session() });
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ id: 1, name: 'London', symbol: 'EURUSD', closedCount: 0, totalR: 0 });

    const list = await (await send('GET', '')).json() as Record<string, unknown>[];
    expect(list).toHaveLength(1);
    expect(list[0]).not.toHaveProperty('data');

    const replaced = await send('PUT', '/1', session({ instant: 1_780_000_300, data: { book: book([{ r: 1.5 }]) } }));
    expect(await replaced.json()).toMatchObject({ instant: 1_780_000_300, closedCount: 1, totalR: 1.5, name: 'London' });
    expect(await (await send('GET', '/1')).json()).toMatchObject({ data: { book: { state: { closed: [{ r: 1.5 }] } } } });

    expect(await (await send('PATCH', '/1', { name: 'New York' })).json()).toMatchObject({ name: 'New York' });
    expect((await send('DELETE', '/1')).status).toBe(204);
    expect(await (await send('GET', '')).json()).toEqual([]);
  });

  it('answers 409 to a name the user already has, whatever its case', async () => {
    await send('POST', '', { name: 'London', ...session() });
    await send('POST', '', { name: 'Tokyo', ...session() });
    expect((await send('POST', '', { name: 'london', ...session() })).status).toBe(409);
    expect((await send('PATCH', '/2', { name: 'LONDON' })).status).toBe(409);
    expect((await send('PATCH', '/1', { name: 'london' })).status).toBe(200);
  });

  it('answers 404 to the session of another user', async () => {
    await send('POST', '', { name: 'London', ...session() });
    userId = 2;
    expect(await (await send('GET', '')).json()).toEqual([]);
    expect((await send('GET', '/1')).status).toBe(404);
    expect((await send('PUT', '/1', session())).status).toBe(404);
    expect((await send('PATCH', '/1', { name: 'Mine' })).status).toBe(404);
    expect((await send('DELETE', '/1')).status).toBe(404);
    expect(store.rows).toHaveLength(1);
    expect((await send('POST', '', { name: 'London', ...session() })).status).toBe(201);
  });

  it('answers 400 to a bad body or id and 409 past the limit of sessions', async () => {
    expect((await send('POST', '', session())).status).toBe(400);
    expect((await send('POST', '', { name: 'London', ...session({ data: {} }) })).status).toBe(400);
    expect((await send('GET', '/abc')).status).toBe(400);
    store.rows = Array.from({ length: MAX_SESSIONS }, (_, i) => ({
      id: i + 1, userId: 1, name: `S${i}`, broker: 'darwinex', symbol: 'EURUSD', instant: 1, closedCount: 0, totalR: 0, data: {}, updatedAt: new Date(),
    }));
    expect((await send('POST', '', { name: 'One more', ...session() })).status).toBe(409);
  });

  it('takes a body over the default 100 kB and answers 413 over 2 MB', async () => {
    const drawings = (bytes: number) => ({ book: book(), drawings: { pad: 'x'.repeat(bytes) } });
    expect((await send('POST', '', { name: 'Big', ...session({ data: drawings(500_000) }) })).status).toBe(201);
    expect((await send('PUT', '/1', session({ data: drawings(2_200_000) }))).status).toBe(413);
  });
});
