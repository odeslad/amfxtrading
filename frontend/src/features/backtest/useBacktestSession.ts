import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, apiSend, errorMessage } from '../../lib/api';
import type { SaveStatusState } from '../../shared/ui';
import type { SessionData } from './backtestSessions';

// What a saved session is for the backend: where it is and the whole session.
export interface SessionPayload {
  broker: string;
  symbol: string;
  instant: number;
  data: SessionData;
}

export interface SavedSession {
  id: number;
  name: string;
}

export interface BacktestSessionControl {
  saved: SavedSession | null;
  status: SaveStatusState;
  error: string | null;
  // Saves the session for the first time; answers why it could not, or null when it did.
  saveAs: (name: string) => Promise<string | null>;
  retry: () => void;
  // Sends what is waiting, without the pause.
  flush: () => void;
  // Leaves the saved session as it is: what follows is not saved.
  detach: () => void;
  // Takes a session that is already saved as the one being worked on.
  attach: (session: SavedSession, payload: SessionPayload) => void;
  // The saved session was renamed in the list.
  rename: (name: string) => void;
}

const AUTOSAVE_DELAY_MS = 1500;
// A request that outlives the page cannot carry more than this.
const KEEPALIVE_MAX_BYTES = 60_000;

// The saved session being worked on: once saved, every change is sent again after a pause.
export function useBacktestSession(payload: SessionPayload | null): BacktestSessionControl {
  const [saved, setSaved] = useState<SavedSession | null>(null);
  const [status, setStatus] = useState<SaveStatusState>('idle');
  const [error, setError] = useState<string | null>(null);
  const savedRef = useRef(saved);
  const payloadRef = useRef(payload);
  const sentRef = useRef('');
  const sendingRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  useEffect(() => {
    savedRef.current = saved;
    payloadRef.current = payload;
  }, [saved, payload]);

  const sendRef = useRef<() => void>(() => {});
  const send = useCallback((leaving = false) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    const target = savedRef.current;
    const current = payloadRef.current;
    if (!target || !current || sendingRef.current) return;
    const body = JSON.stringify(current);
    if (body === sentRef.current) {
      setStatus('saved');
      return;
    }
    sendingRef.current = true;
    setStatus('saving');
    apiSend(`/backtest-sessions/${target.id}`, 'PUT', current, { keepalive: leaving && body.length < KEEPALIVE_MAX_BYTES })
      .then(() => {
        if (savedRef.current?.id !== target.id) return;
        sentRef.current = body;
        setError(null);
        setStatus('saved');
      })
      .catch(err => {
        if (savedRef.current?.id !== target.id) return;
        setError(errorMessage(err));
        setStatus('error');
      })
      .finally(() => {
        sendingRef.current = false;
        // What changed while this one travelled goes next.
        if (savedRef.current?.id === target.id && payloadRef.current && JSON.stringify(payloadRef.current) !== sentRef.current && timerRef.current === null) {
          timerRef.current = window.setTimeout(() => sendRef.current(), AUTOSAVE_DELAY_MS);
        }
      });
  }, []);
  useEffect(() => { sendRef.current = send; }, [send]);

  useEffect(() => {
    if (!saved || !payload) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => send(), AUTOSAVE_DELAY_MS);
  }, [saved, payload, send]);

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden' && timerRef.current !== null) send(true); };
    const onLeave = () => { if (timerRef.current !== null) send(true); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onLeave);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onLeave);
      if (timerRef.current !== null) send(true);
    };
  }, [send]);

  const saveAs = useCallback(async (name: string): Promise<string | null> => {
    const current = payloadRef.current;
    if (!current) return 'Load a date first.';
    try {
      const created = await apiSend<SavedSession>('/backtest-sessions', 'POST', { name, ...current });
      sentRef.current = JSON.stringify(current);
      setSaved({ id: created.id, name: created.name });
      setError(null);
      setStatus('saved');
      return null;
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) return err.message.startsWith('at most') ? 'You have 100 saved sessions: delete one first.' : 'You already have a session with that name.';
      return errorMessage(err, 'The session could not be saved. Try again.');
    }
  }, []);

  const retry = useCallback(() => send(), [send]);
  const flush = useCallback(() => { if (timerRef.current !== null) send(); }, [send]);

  const detach = useCallback(() => {
    if (timerRef.current !== null) send();
    setSaved(null);
    setError(null);
    setStatus('idle');
    sentRef.current = '';
  }, [send]);

  const attach = useCallback((session: SavedSession, current: SessionPayload) => {
    if (timerRef.current !== null) send();
    sentRef.current = JSON.stringify(current);
    setSaved(session);
    setError(null);
    setStatus('saved');
  }, [send]);

  const rename = useCallback((name: string) => setSaved(prev => (prev ? { ...prev, name } : prev)), []);

  return { saved, status, error, saveAs, retry, flush, detach, attach, rename };
}
