import { Router } from 'express';
import type { AuthRequest } from '../middleware/requireAuth';
import { asyncRoute } from '../middleware/asyncRoute';
import { NotFound } from '../middleware/errors';
import { bodyRecord, singleQuery } from '../middleware/parse';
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

export default router;
