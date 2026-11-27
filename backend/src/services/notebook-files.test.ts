import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import type { AddressInfo } from 'net';
import express from 'express';

const db = vi.hoisted(() => ({
  notebookNote: { upsert: vi.fn(), findUnique: vi.fn(), delete: vi.fn() },
  notebookScreenshot: { create: vi.fn(), delete: vi.fn(), findFirst: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock('../db/client', () => ({ db }));
vi.mock('../config', async () => {
  const { mkdtempSync } = await import('fs');
  const { tmpdir } = await import('os');
  const { join } = await import('path');
  return { config: { notebookDir: mkdtempSync(join(tmpdir(), 'amfx-notebook-')) } };
});

import {
  MAX_SCREENSHOT_BYTES, deleteScreenshot, detectImageType, findScreenshotFile, prepareNotebookDir, receiveUpload, screenshotPath, storeScreenshot,
} from './notebook-files';
import { BadRequest, NotFound, errorHandler } from '../middleware/errors';
import { config } from '../config';

const notebookDir = config.notebookDir;

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WEBP')]);
const PDF = Buffer.from('%PDF-1.7\n....');
const day = new Date('2026-11-27T00:00:00Z');

async function tempUpload(content: Buffer): Promise<Express.Multer.File> {
  const file = path.join(notebookDir, 'tmp', `${Math.random().toString(36).slice(2)}.upload`);
  await fs.writeFile(file, content);
  return { path: file, size: content.length, originalname: 'shot.png' } as Express.Multer.File;
}

const tmpFiles = async () => fs.readdir(path.join(notebookDir, 'tmp'));

beforeAll(prepareNotebookDir);
afterAll(() => fs.rm(notebookDir, { recursive: true, force: true }));
beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation(async (fn: (tx: typeof db) => Promise<unknown>) => fn(db));
  db.notebookNote.upsert.mockResolvedValue({ id: 7 });
});

describe('detectImageType', () => {
  it('recognises PNG, JPEG and WebP by their bytes', () => {
    expect(detectImageType(PNG)?.mimeType).toBe('image/png');
    expect(detectImageType(JPEG)?.mimeType).toBe('image/jpeg');
    expect(detectImageType(WEBP)?.mimeType).toBe('image/webp');
  });

  it('rejects anything else, whatever its name says', () => {
    expect(detectImageType(PDF)).toBeNull();
    expect(detectImageType(Buffer.from([0x89, 0x50]))).toBeNull();
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
  });
});

describe('storeScreenshot', () => {
  it('writes the row on the note of the user and day, then moves the file to its final name', async () => {
    db.notebookScreenshot.create.mockImplementation(async ({ data }: { data: { fileName: string } }) => ({ id: 3, fileName: data.fileName, originalName: 'shot.png', mimeType: 'image/png', sizeBytes: 12, createdAt: day }));
    const result = await storeScreenshot(1, day, await tempUpload(PNG));
    expect(db.notebookNote.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { userId_day: { userId: 1, day } } }));
    const fileName = (db.notebookScreenshot.create.mock.calls[0]?.[0] as { data: { fileName: string; mimeType: string } }).data;
    expect(fileName.mimeType).toBe('image/png');
    expect(fileName.fileName).toMatch(/^[0-9a-f-]{36}\.png$/);
    expect(await fs.readFile(screenshotPath(fileName.fileName))).toEqual(PNG);
    expect(result).toEqual({ id: 3, originalName: 'shot.png', mimeType: 'image/png', sizeBytes: 12, createdAt: day });
    expect(await tmpFiles()).toEqual([]);
  });

  it('rejects other content and removes the temp file without writing anything', async () => {
    await expect(storeScreenshot(1, day, await tempUpload(PDF))).rejects.toThrow(BadRequest);
    expect(db.$transaction).not.toHaveBeenCalled();
    expect(await tmpFiles()).toEqual([]);
  });

  it('removes the temp file when the row cannot be written', async () => {
    db.notebookScreenshot.create.mockRejectedValue(new Error('db down'));
    await expect(storeScreenshot(1, day, await tempUpload(JPEG))).rejects.toThrow('db down');
    expect(await tmpFiles()).toEqual([]);
  });
});

describe('ownership', () => {
  it('finds a screenshot only through a note of the user', async () => {
    db.notebookScreenshot.findFirst.mockResolvedValue(null);
    await expect(findScreenshotFile(5, 3)).rejects.toThrow(NotFound);
    await expect(deleteScreenshot(5, 3)).rejects.toThrow(NotFound);
    expect(db.notebookScreenshot.findFirst.mock.calls[0]?.[0]?.where).toEqual({ id: 3, note: { userId: 5 } });
    expect(db.notebookScreenshot.delete).not.toHaveBeenCalled();
  });
});

describe('deleteScreenshot', () => {
  it('deletes the row and the file, and the note when nothing is left in it', async () => {
    await fs.writeFile(screenshotPath('gone.png'), PNG);
    db.notebookScreenshot.findFirst.mockResolvedValue({ id: 3, fileName: 'gone.png', mimeType: 'image/png', noteId: 7 });
    db.notebookNote.findUnique.mockResolvedValue({ text: ' ', _count: { trades: 0, screenshots: 0 } });
    await deleteScreenshot(5, 3);
    expect(db.notebookScreenshot.delete).toHaveBeenCalledWith({ where: { id: 3 } });
    expect(db.notebookNote.delete).toHaveBeenCalledWith({ where: { id: 7 } });
    await expect(fs.access(screenshotPath('gone.png'))).rejects.toThrow();
  });

  it('keeps a note that still has text', async () => {
    db.notebookScreenshot.findFirst.mockResolvedValue({ id: 3, fileName: 'missing.png', mimeType: 'image/png', noteId: 7 });
    db.notebookNote.findUnique.mockResolvedValue({ text: 'plan', _count: { trades: 0, screenshots: 0 } });
    await deleteScreenshot(5, 3);
    expect(db.notebookNote.delete).not.toHaveBeenCalled();
  });
});

describe('receiveUpload over HTTP', () => {
  const app = express();
  app.post('/upload', (req, res, next) => {
    receiveUpload(req, res).then(async (file) => { await fs.unlink(file.path); res.json({ size: file.size }); }).catch(next);
  });
  app.use(errorHandler);
  const server = app.listen(0);
  const url = () => `http://127.0.0.1:${(server.address() as AddressInfo).port}/upload`;
  afterAll(() => new Promise<void>(resolve => server.close(() => resolve())));

  const post = (bytes: number, field = 'file') => {
    const form = new FormData();
    form.append(field, new Blob([Buffer.alloc(bytes)]), 'shot.png');
    return fetch(url(), { method: 'POST', body: form });
  };

  it('accepts a file up to 10 MB', async () => {
    const res = await post(1024);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ size: 1024 });
  });

  it('answers 413 over 10 MB and leaves no temp file behind', async () => {
    const res = await post(MAX_SCREENSHOT_BYTES + 1);
    expect(res.status).toBe(413);
    expect(((await res.json()) as { message: string }).message).toMatch(/10 MB/);
    expect(await tmpFiles()).toEqual([]);
  });

  it('answers 400 without a file in the field "file"', async () => {
    expect((await post(10, 'other')).status).toBe(400);
  });
});
