import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import type { Request, Response } from 'express';
import multer from 'multer';
import { config } from '../config';
import { db } from '../db/client';
import { BadRequest, HttpError, NotFound } from '../middleware/errors';
import type { NoteScreenshot } from './notebook';

// Spec 065: screenshots live as files in NOTEBOOK_DIR (outside the repo on the VPS) and are only
// served through the authenticated route. Uploads land in tmp/ and get their final name after their row exists.

export const MAX_SCREENSHOT_BYTES = 10 * 1024 * 1024;

export type ImageType = { ext: 'png' | 'jpg' | 'webp'; mimeType: 'image/png' | 'image/jpeg' | 'image/webp' };

const tmpDir = (): string => path.join(config.notebookDir, 'tmp');
export const screenshotPath = (fileName: string): string => path.join(config.notebookDir, fileName);

export async function prepareNotebookDir(): Promise<void> {
  await fs.mkdir(tmpDir(), { recursive: true });
  for (const leftover of await fs.readdir(tmpDir())) await removeFile(path.join(tmpDir(), leftover));
}

export async function removeFile(file: string): Promise<void> {
  try {
    await fs.unlink(file);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') console.error(`[NOTEBOOK] could not delete ${file}`, err);
  }
}

export function detectImageType(head: Buffer): ImageType | null {
  if (head.length >= 8 && head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mimeType: 'image/png' };
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return { ext: 'jpg', mimeType: 'image/jpeg' };
  if (head.length >= 12 && head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP') return { ext: 'webp', mimeType: 'image/webp' };
  return null;
}

async function readHead(file: string): Promise<Buffer> {
  const handle = await fs.open(file, 'r');
  try {
    const head = Buffer.alloc(12);
    const { bytesRead } = await handle.read(head, 0, 12, 0);
    return head.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, tmpDir()),
    filename: (_req, _file, cb) => cb(null, `${randomUUID()}.upload`),
  }),
  limits: { fileSize: MAX_SCREENSHOT_BYTES, files: 1, fields: 0 },
}).single('file');

// Runs multer and gives back the temp file, mapping its errors to clear HTTP answers.
export function receiveUpload(req: Request, res: Response): Promise<Express.Multer.File> {
  return new Promise((resolve, reject) => {
    upload(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError) {
        reject(err.code === 'LIMIT_FILE_SIZE'
          ? new HttpError(413, `the screenshot must be at most ${MAX_SCREENSHOT_BYTES / 1024 / 1024} MB`)
          : new BadRequest(`upload one image in the field "file" (${err.code})`));
        return;
      }
      if (err) { reject(err); return; }
      if (!req.file) { reject(new BadRequest('upload one image in the field "file"')); return; }
      resolve(req.file);
    });
  });
}

export async function storeScreenshot(userId: number, day: Date, file: Express.Multer.File): Promise<NoteScreenshot> {
  const type = detectImageType(await readHead(file.path));
  if (!type) {
    await removeFile(file.path);
    throw new BadRequest('the screenshot must be a PNG, JPEG or WebP image');
  }
  const fileName = `${randomUUID()}.${type.ext}`;
  let screenshot: NoteScreenshot & { fileName: string };
  try {
    screenshot = await db.$transaction(async (tx) => {
      const note = await tx.notebookNote.upsert({
        where: { userId_day: { userId, day } },
        create: { userId, day },
        update: {},
        select: { id: true },
      });
      return tx.notebookScreenshot.create({
        data: { noteId: note.id, fileName, originalName: file.originalname.slice(0, 200), mimeType: type.mimeType, sizeBytes: file.size },
        select: { id: true, fileName: true, originalName: true, mimeType: true, sizeBytes: true, createdAt: true },
      });
    });
  } catch (err) {
    await removeFile(file.path);
    throw err;
  }
  try {
    await fs.rename(file.path, screenshotPath(fileName));
  } catch (err) {
    await db.notebookScreenshot.delete({ where: { id: screenshot.id } });
    await removeFile(file.path);
    throw err;
  }
  const { fileName: _stored, ...metadata } = screenshot;
  return metadata;
}

const ownedScreenshot = (userId: number, id: number) =>
  db.notebookScreenshot.findFirst({ where: { id, note: { userId } }, select: { id: true, fileName: true, mimeType: true, noteId: true } });

export async function findScreenshotFile(userId: number, id: number): Promise<{ file: string; mimeType: string }> {
  const screenshot = await ownedScreenshot(userId, id);
  if (!screenshot) throw new NotFound('screenshot not found');
  return { file: screenshotPath(screenshot.fileName), mimeType: screenshot.mimeType };
}

// Deletes the row (and the note when nothing is left in it), then the file.
export async function deleteScreenshot(userId: number, id: number): Promise<void> {
  const screenshot = await ownedScreenshot(userId, id);
  if (!screenshot) throw new NotFound('screenshot not found');
  await db.$transaction(async (tx) => {
    await tx.notebookScreenshot.delete({ where: { id: screenshot.id } });
    const note = await tx.notebookNote.findUnique({
      where: { id: screenshot.noteId },
      select: { text: true, _count: { select: { trades: true, screenshots: true } } },
    });
    if (note && note.text.trim() === '' && note._count.trades === 0 && note._count.screenshots === 0) {
      await tx.notebookNote.delete({ where: { id: screenshot.noteId } });
    }
  });
  await removeFile(screenshotPath(screenshot.fileName));
}
