import { Router } from 'express';
import type { AuthRequest } from '../middleware/requireAuth';
import { asyncRoute } from '../middleware/asyncRoute';
import { NotFound } from '../middleware/errors';
import { bodyRecord, intParam, singleQuery } from '../middleware/parse';
import { deleteScreenshot, findScreenshotFile, receiveUpload, storeScreenshot } from '../services/notebook-files';
import {
  SUMMARY_RANGE_MAX_DAYS, TRADE_RANGE_MAX_DAYS,
  getNote, listSummaries, listTrades, parseDay, parseNoteInput, parseRange, saveNote,
} from '../services/notebook';

const router = Router();

router.get('/notes', asyncRoute<AuthRequest>(async (req, res) => {
  const { from, to } = parseRange(singleQuery(req.query, 'from'), singleQuery(req.query, 'to'), SUMMARY_RANGE_MAX_DAYS);
  res.json(await listSummaries(req.userId!, from, to));
}));

router.get('/notes/:day', asyncRoute<AuthRequest>(async (req, res) => {
  const note = await getNote(req.userId!, parseDay(req.params['day'], 'day'));
  if (!note) throw new NotFound('no note for this day');
  res.json(note);
}));

router.put('/notes/:day', asyncRoute<AuthRequest>(async (req, res) => {
  const day = parseDay(req.params['day'], 'day');
  const note = await saveNote(req.userId!, day, parseNoteInput(bodyRecord(req.body)));
  if (!note) {
    res.status(204).end();
    return;
  }
  res.json(note);
}));

router.get('/trades', asyncRoute<AuthRequest>(async (req, res) => {
  const day = singleQuery(req.query, 'day');
  const { from, to } = day !== undefined
    ? { from: parseDay(day, 'day'), to: parseDay(day, 'day') }
    : parseRange(singleQuery(req.query, 'from'), singleQuery(req.query, 'to'), TRADE_RANGE_MAX_DAYS);
  res.json(await listTrades(from, to, singleQuery(req.query, 'q')));
}));

router.post('/notes/:day/screenshots', asyncRoute<AuthRequest>(async (req, res) => {
  const day = parseDay(req.params['day'], 'day');
  const file = await receiveUpload(req, res);
  res.status(201).json(await storeScreenshot(req.userId!, day, file));
}));

router.get('/screenshots/:id', asyncRoute<AuthRequest>(async (req, res) => {
  const { file, mimeType } = await findScreenshotFile(req.userId!, intParam(req.params['id'], 'id', { min: 1 })!);
  res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
  res.type(mimeType).sendFile(file, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'screenshot file not found' });
  });
}));

router.delete('/screenshots/:id', asyncRoute<AuthRequest>(async (req, res) => {
  await deleteScreenshot(req.userId!, intParam(req.params['id'], 'id', { min: 1 })!);
  res.status(204).end();
}));

export default router;
