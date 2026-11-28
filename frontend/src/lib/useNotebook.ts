import { useEffect, useState } from 'react';
import { ApiError, apiFetch, apiSend, apiUrl, errorFrom } from './api';

export interface NoteSummary {
  day: string;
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
  openTime: string;
  closeTime: string;
  result: number;
}

export interface NoteScreenshot {
  id: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface Note {
  day: string;
  text: string;
  updatedAt: string;
  trades: NotebookTrade[];
  screenshots: NoteScreenshot[];
}

export interface NoteInput {
  text: string;
  tickets: number[];
}

export const emptyNote = (day: string): Note => ({ day, text: '', updatedAt: '', trades: [], screenshots: [] });

export const fetchSummaries = (from: string, to: string, signal?: AbortSignal): Promise<NoteSummary[]> =>
  apiFetch<NoteSummary[]>(`/notebook/notes?from=${from}&to=${to}`, { signal });

export async function fetchNote(day: string, signal?: AbortSignal): Promise<Note> {
  try {
    return await apiFetch<Note>(`/notebook/notes/${day}`, { signal });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return emptyNote(day);
    throw err;
  }
}

export async function saveNote(day: string, input: NoteInput): Promise<Note> {
  const note = await apiSend<Note | undefined>(`/notebook/notes/${day}`, 'PUT', input);
  return note ?? emptyNote(day);
}

export function fetchNotebookTrades(query: { day: string } | { from: string; to: string; q?: string }, signal?: AbortSignal): Promise<NotebookTrade[]> {
  const params = new URLSearchParams(Object.entries(query).filter(([, value]) => value !== undefined && value !== ''));
  return apiFetch<NotebookTrade[]>(`/notebook/trades?${params}`, { signal });
}

export const screenshotUrl = (id: number): string => apiUrl(`/notebook/screenshots/${id}`);

export const deleteScreenshot = (id: number): Promise<void> => apiSend(`/notebook/screenshots/${id}`, 'DELETE');

// XMLHttpRequest instead of fetch: it is the only browser API that reports upload progress.
export function uploadScreenshot(day: string, file: File, onProgress: (percent: number) => void): Promise<NoteScreenshot> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', apiUrl(`/notebook/notes/${day}/screenshots`));
    request.withCredentials = true;
    request.upload.onprogress = (event) => { if (event.lengthComputable) onProgress((event.loaded / event.total) * 100); };
    request.onerror = () => reject(new Error('Network error'));
    request.onload = () => {
      const response = new Response(request.responseText, { status: request.status });
      if (request.status >= 200 && request.status < 300) resolve(JSON.parse(request.responseText) as NoteScreenshot);
      else errorFrom(response).then((message) => reject(new ApiError(request.status, message)), reject);
    };
    const form = new FormData();
    form.append('file', file);
    request.send(form);
  });
}

export function useNoteSummaries(from: string, to: string, refreshKey = 0): { summaries: NoteSummary[] | null; error: string | null } {
  const [state, setState] = useState<{ range: string; summaries: NoteSummary[] | null; error: string | null }>({ range: '', summaries: null, error: null });
  const range = `${from}/${to}/${refreshKey}`;

  useEffect(() => {
    const ac = new AbortController();
    fetchSummaries(from, to, ac.signal)
      .then((summaries) => setState({ range, summaries, error: null }))
      .catch((err: unknown) => {
        if (!ac.signal.aborted) setState({ range, summaries: [], error: err instanceof Error ? err.message : 'Network error' });
      });
    return () => ac.abort();
  }, [from, to, range]);

  return state.range === range ? state : { summaries: null, error: null };
}
