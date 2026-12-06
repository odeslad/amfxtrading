import type { Tone } from '../../shared/ui/Data/Data';

// Spec 079: one action of the engine, as GET /engine/events and the WS `engine_event` send it.
export interface EngineEvent {
  id: number;
  at: string;
  broker: string | null;
  symbol: string | null;
  crossAt: string | null;
  direction: string | null;
  action: string;
  detail: string;
}

export const ALL_ACCOUNTS = '';
export const PAGE_SIZE = 50;

const ACTION_TONE: Record<string, Tone> = {
  open: 'green', place: 'green', fill: 'green',
  reject: 'red', fail: 'red',
  skip: 'gold',
};

export const actionTone = (action: string): Tone => ACTION_TONE[action] ?? 'neutral';

export const matchesAccount = (event: EngineEvent, account: string): boolean =>
  account === ALL_ACCOUNTS || event.broker === account;

// A live event goes on top once, and only if it belongs to the chosen account.
export function withLiveEvent(events: EngineEvent[], event: EngineEvent, account: string): EngineEvent[] {
  if (!matchesAccount(event, account) || events.some(e => e.id === event.id)) return events;
  return [event, ...events];
}

const madrid = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
});

export const madridTime = (iso: string): string => madrid.format(new Date(iso)).replace(',', '');
