import type { PersistedDrawing } from '../chart/DrawingTools';
import type { Book, PositionsState } from './backtestPositions';
import { STEP_TIMEFRAMES, type StepTimeframe } from './replayCandles';

// The format of a saved session; a session saved with another version is not opened.
export const SESSION_VERSION = 1;
// The undo log repeats the state on every entry: only the most recent changes are saved.
export const SAVED_LOG_MAX = 300;

export interface SessionSetup {
  step: StepTimeframe;
  timeframe: string;
  split: boolean;
  rightTimeframe: string;
  // The spread of the pair as typed in the bar, in pips.
  spread: string;
}

export type SessionDrawings = Record<string, PersistedDrawing[]>;

export interface SessionData {
  version: number;
  setup: SessionSetup;
  book: Book;
  // By pair and timeframe, as the page keeps them.
  drawings: SessionDrawings;
}

export const buildSessionData = (setup: SessionSetup, book: Book, drawings: ReadonlyMap<string, PersistedDrawing[]>): SessionData => ({
  version: SESSION_VERSION,
  setup,
  book: { state: book.state, log: book.log.slice(-SAVED_LOG_MAX) },
  drawings: Object.fromEntries([...drawings].filter(([, items]) => items.length > 0)),
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isRecordList = (value: unknown): value is Record<string, unknown>[] => Array.isArray(value) && value.every(isRecord);

const isState = (value: unknown): value is PositionsState =>
  isRecord(value) && isRecordList(value['open']) && isRecordList(value['pending']) && isRecordList(value['closed'])
  && isRecordList(value['ties']) && typeof value['nextId'] === 'number';

const isBook = (value: unknown): value is Book =>
  isRecord(value) && isState(value['state']) && Array.isArray(value['log'])
  && value['log'].every(entry => isRecord(entry) && typeof entry['instant'] === 'number' && isState(entry['before']));

const isSetup = (value: unknown): value is SessionSetup =>
  isRecord(value) && STEP_TIMEFRAMES.some(tf => tf === value['step']) && typeof value['timeframe'] === 'string'
  && typeof value['split'] === 'boolean' && typeof value['rightTimeframe'] === 'string' && typeof value['spread'] === 'string';

const isDrawings = (value: unknown): value is SessionDrawings => isRecord(value) && Object.values(value).every(isRecordList);

// What the backend returns for a session, checked before it reaches the page; null when it is
// another version or not a session.
export const readSessionData = (raw: unknown): SessionData | null => {
  if (!isRecord(raw) || raw['version'] !== SESSION_VERSION) return null;
  const { setup, book, drawings } = raw;
  if (!isSetup(setup) || !isBook(book) || !isDrawings(drawings)) return null;
  return { version: SESSION_VERSION, setup, book, drawings };
};
