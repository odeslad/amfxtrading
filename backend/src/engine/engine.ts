import type { TickBatch } from '../bridge/pipe-reader';
import { sendCommand } from '../bridge/send-command';
import { errorText } from '../bridge/command-io';
import { config } from '../config';
import { db } from '../db/client';
import { getPipSize } from '../indicators/pip-size';
import { calculateLots } from '../services/sizing';
import { getAccount } from '../store/accounts';
import { getAllBids, getAsk, getBid } from '../store/ticks';
import { recordEngineEvent, type EngineAction } from './engine-events';
import type { Direction, SignalRecord } from '../watchlist/watchlist-rules';
import type { PairSignals } from '../watchlist/watchlist';
import {
  ENGINE_MAGIC, MAX_SPREAD_WINDOW_MIN, clockText, crossedFrom, entryOrder, inOpeningHours, isEngineMagic, isManualChange,
  isSessionEnd, limitStillValid, spreadTooWide, targetPrice,
} from './engine-rules';

// Spec 077: trades each watchlist signal of the chosen accounts. The stop and the target sit on
// the broker's order; the engine closes at the next signal of the pair and at the day change,
// cancels limits whose stop is touched and lets go of what the trader changes by hand.

const M5_MS = 300_000;
// A signal older than this when heard (a restart, the engine turned on late) is not traded.
const FRESH_MS = 2 * M5_MS;
// The EA's positions can lag the result a little; an entry missing this long has ended.
const GONE_MS = 10_000;
const SPREAD_KEEP_MS = MAX_SPREAD_WINDOW_MIN * 60_000;
const SPREAD_SAMPLE_MS = 1_000;

// Spec 082: one set per account; the master switch sits apart.
export interface AccountSettingsValue {
  on: boolean;
  fromHour: number;
  target: number;
  spreadSaving: boolean;
  riskPct: number;
  pauseFrom: number;
  pauseTo: number;
  spreadRatio: number;
  spreadWindow: number;
  pairsOff: string[];
}

interface LiveEntry {
  id: number;
  broker: string;
  symbol: string;
  crossAt: number;
  direction: Direction;
  stop: number;
  ticket: number | null;
  kind: 'market' | 'limit';
  state: 'pending' | 'open';
  expected: { sl: number; tp: number | null } | null;
  missingSince: number | null;
  ending: boolean;
  superseded: boolean;
}

interface EnginePosition {
  ticket: number;
  symbol: string;
  type: number;
  sl: number;
  tp: number;
  magic?: number;
}

const entries = new Map<number, LiveEntry>();
const dayOfBroker = new Map<string, number>();
const unknownWarned = new Set<string>();
const spreads = new Map<string, { at: number; spread: number }[]>();

function recordSpread(broker: string, symbol: string, spread: number, now: number): void {
  const key = `${broker}:${symbol}`;
  const samples = spreads.get(key) ?? [];
  const last = samples[samples.length - 1];
  if (!last || now - last.at >= SPREAD_SAMPLE_MS) samples.push({ at: now, spread });
  while (samples.length > 0 && now - samples[0].at > SPREAD_KEEP_MS) samples.shift();
  spreads.set(key, samples);
}

// The average over the last windowMin minutes before the newest sample.
function averageSpread(broker: string, symbol: string, windowMin: number): number | null {
  const samples = spreads.get(`${broker}:${symbol}`);
  if (!samples || samples.length === 0) return null;
  const since = samples[samples.length - 1].at - windowMin * 60_000;
  const recent = samples.filter(s => s.at >= since);
  return recent.reduce((sum, s) => sum + s.spread, 0) / recent.length;
}
let commandSeq = 0;

interface EventRef { broker: string; symbol: string; crossAt: number; direction?: Direction }

// One line in the log and one row in engine_events (spec 079) per action.
const record = (e: EventRef, action: EngineAction, detail: string): void => {
  void recordEngineEvent({ broker: e.broker, symbol: e.symbol, crossAt: new Date(e.crossAt), direction: e.direction ?? null, action, detail });
};

const REASON_TEXT: Record<string, string> = {
  'next signal': 'Next signal',
  'session end': 'Session end (22:45)',
  'day end': 'Day end',
  'stop touched': 'Stop touched before the fill',
  'order gone': 'Order gone (filled and closed, or deleted)',
  'closed by broker': 'Stop or target hit (closed by broker)',
  manual: 'Changed by hand, left alone',
};

const reasonText = (reason: string): string => REASON_TEXT[reason] ?? reason;
const digitsOf = (symbol: string): number => Math.max(0, Math.round(-Math.log10(getPipSize(symbol) / 10)));
const priceText = (price: number, symbol: string): string => price.toFixed(digitsOf(symbol));
const sideText = (direction: Direction): string => (direction === 'buy' ? 'Buy' : 'Sell');

const roundTo = (price: number, symbol: string): number => {
  const step = getPipSize(symbol) / 10;
  return Math.round(price / step) * step;
};

const nextCommandId = (): string => `eng_${Date.now().toString(36)}_${(commandSeq++).toString(36)}`;

export const ACCOUNT_DEFAULTS: AccountSettingsValue = {
  on: false, fromHour: 23, target: 0, spreadSaving: true, riskPct: 0.5, pauseFrom: 22 * 60 + 45, pauseTo: 2 * 60, spreadRatio: 2, spreadWindow: 10, pairsOff: [],
};

export async function getMasterOn(): Promise<boolean> {
  const row = await db.engineSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  return row.on;
}

const accountValue = (row: Omit<AccountSettingsValue, 'pairsOff'> & { pairsOff: string[] | null }): AccountSettingsValue => ({
  on: row.on, fromHour: row.fromHour, target: row.target, spreadSaving: row.spreadSaving, riskPct: row.riskPct,
  pauseFrom: row.pauseFrom, pauseTo: row.pauseTo, spreadRatio: row.spreadRatio, spreadWindow: row.spreadWindow,
  pairsOff: row.pairsOff ?? [],
});

// Every given broker, with the defaults (off) where it has no row.
export async function getAccountsSettings(brokers: string[]): Promise<Map<string, AccountSettingsValue>> {
  const rows = await db.engineAccountSettings.findMany({ where: { broker: { in: brokers } } });
  const byBroker = new Map(rows.map(row => [row.broker, accountValue(row)]));
  return new Map(brokers.map(broker => [broker, byBroker.get(broker) ?? ACCOUNT_DEFAULTS]));
}

async function getAccountSettings(broker: string): Promise<AccountSettingsValue> {
  const row = await db.engineAccountSettings.findUnique({ where: { broker } });
  return row ? accountValue(row) : ACCOUNT_DEFAULTS;
}

async function finish(entry: LiveEntry, reason: string, announce = true): Promise<void> {
  entries.delete(entry.id);
  await db.engineEntry.update({ where: { id: entry.id }, data: { state: 'done', reason } });
  if (announce) record(entry, 'done', `${reasonText(reason)} · ticket ${entry.ticket ?? '-'}`);
}

const bridgeOf = (broker: string): string | null => config.brokers.find(b => b.name === broker)?.bridgePath ?? null;

// Closes an open trade or cancels a pending limit (the EA's close deletes pending orders too).
async function endEntry(entry: LiveEntry, reason: string): Promise<void> {
  if (entry.ending) return;
  if (entry.ticket === null) { entry.superseded = true; return; }
  const bridge = bridgeOf(entry.broker);
  if (!bridge) return;
  entry.ending = true;
  const action = entry.state === 'pending' ? 'cancel' : 'close';
  const outcome = await sendCommand(entry.broker, bridge, {
    id: nextCommandId(), action: 'close', broker: entry.broker, symbol: entry.symbol, ticket: entry.ticket, sl: 0, tp: 0,
  });
  if (outcome.kind === 'result' && outcome.result.status === 'ok') {
    record(entry, action, `${reasonText(reason)} · ticket ${entry.ticket}`);
    await finish(entry, reason, false);
    return;
  }
  entry.ending = false;
  const why = outcome.kind === 'result' ? errorText(outcome.result) ?? outcome.result.status : outcome.kind;
  record(entry, 'fail', `${action} refused: ${why} · ticket ${entry.ticket}`);
}

const isFresh = (signal: SignalRecord, m5Time: number): boolean => signal.crossAt.getTime() >= m5Time - FRESH_MS;

async function openEntry(broker: string, symbol: string, signal: SignalRecord, settings: AccountSettingsValue): Promise<void> {
  const crossAt = signal.crossAt.getTime();
  const ref: EventRef = { broker, symbol, crossAt, direction: signal.direction };
  const bridge = bridgeOf(broker);
  const account = getAccount(broker);
  const bid = getBid(broker, symbol);
  const ask = getAsk(broker, symbol);
  if (!bridge || !account || bid === null || ask === null) { record(ref, 'skip', 'No account or price yet'); return; }
  const average = averageSpread(broker, symbol, settings.spreadWindow);
  if (spreadTooWide(ask - bid, average, settings.spreadRatio)) {
    record(ref, 'skip', `Spread ${priceText(ask - bid, symbol)} over ${settings.spreadRatio}× the ${settings.spreadWindow}-min average ${priceText(average ?? 0, symbol)}`);
    return;
  }

  const sized = calculateLots({
    balance: account.balance, riskPct: settings.riskPct, entryPrice: signal.price, slPrice: signal.stop,
    symbol, accountCurrency: account.currency, bids: getAllBids(broker),
  });
  if (!sized.ok) { record(ref, 'skip', sized.error); return; }

  const order = entryOrder(signal.direction, signal.price, bid, ask, settings.spreadSaving);
  const sl = roundTo(signal.stop, symbol);
  const target = targetPrice(signal.direction, signal.price, signal.stop, settings.target);
  const tp = target === null ? null : roundTo(target, symbol);

  let row: { id: number };
  try {
    row = await db.engineEntry.create({
      data: { broker, symbol, crossAt: signal.crossAt, direction: signal.direction, price: signal.price, stop: signal.stop, kind: order.kind, state: 'pending' },
    });
  } catch {
    return;   // already traded (unique broker + pair + signal)
  }
  const entry: LiveEntry = {
    id: row.id, broker, symbol, crossAt, direction: signal.direction, stop: signal.stop, ticket: null,
    kind: order.kind, state: 'pending', expected: { sl, tp }, missingSince: null, ending: false, superseded: false,
  };
  entries.set(entry.id, entry);

  const action = order.kind === 'market' ? signal.direction : `${signal.direction}limit`;
  const outcome = await sendCommand(broker, bridge, {
    id: nextCommandId(), action, broker, symbol, lots: sized.lots, sl, tp: tp ?? 0,
    ...(order.kind === 'limit' ? { price: roundTo(order.price, symbol) } : {}),
    magic: ENGINE_MAGIC,
  });
  if (outcome.kind !== 'result' || outcome.result.status !== 'ok' || !outcome.result.ticket) {
    const why = outcome.kind === 'result' ? errorText(outcome.result) ?? outcome.result.status : outcome.kind;
    record(entry, 'reject', `EA: ${why}`);
    await finish(entry, `rejected: ${why}`, false);
    return;
  }
  entry.ticket = outcome.result.ticket;
  entry.state = order.kind === 'market' ? 'open' : 'pending';
  await db.engineEntry.update({ where: { id: entry.id }, data: { ticket: entry.ticket, state: entry.state } });
  const levels = `SL ${priceText(sl, symbol)}${tp === null ? '' : ` · TP ${priceText(tp, symbol)}`} · ticket ${entry.ticket}`;
  if (order.kind === 'market') record(entry, 'open', `${sideText(signal.direction)} ${sized.lots} lots at market · ${levels}`);
  else record(entry, 'place', `${sideText(signal.direction)} limit ${sized.lots} lots at ${priceText(order.price, symbol)} · ${levels}`);
  if (entry.superseded) await endEntry(entry, 'next signal');
}

// After each watchlist rebuild: a new last signal of the pair ends its entry and opens the next.
export async function onEngineSignals({ broker, symbol, m5Time, signals }: PairSignals): Promise<void> {
  const signal = signals[signals.length - 1];
  if (!signal || !isFresh(signal, m5Time)) return;
  const crossAt = signal.crossAt.getTime();
  const current = [...entries.values()].filter(e => e.broker === broker && e.symbol === symbol && e.crossAt < crossAt);
  if (current.length === 0 && [...entries.values()].some(e => e.broker === broker && e.symbol === symbol && e.crossAt === crossAt)) return;
  for (const entry of current) await endEntry(entry, 'next signal');

  if (!(await getMasterOn())) return;
  const settings = await getAccountSettings(broker);
  if (!settings.on) return;
  if (!crossedFrom(signal.crossAt, settings.fromHour)) return;
  if (settings.pairsOff.includes(symbol)) { record({ broker, symbol, crossAt, direction: signal.direction }, 'skip', 'Pair off'); return; }
  if (!inOpeningHours(signal.crossAt, settings.pauseFrom, settings.pauseTo)) {
    record({ broker, symbol, crossAt, direction: signal.direction }, 'skip', `Outside ${clockText(settings.pauseTo)}–${clockText(settings.pauseFrom)}`);
    return;
  }
  if (signal.stoppedAt) { record({ broker, symbol, crossAt, direction: signal.direction }, 'skip', 'Already stopped'); return; }
  await openEntry(broker, symbol, signal, settings);
}

// Ticks: a pending limit whose stop is touched is cancelled; the day change ends everything.
export function evaluateEngineTicks(broker: string, batch: TickBatch, now = Date.now()): void {
  for (const tick of batch) {
    recordSpread(broker, tick.symbol, tick.ask - tick.bid, now);
    if (tick.m5_time > 0 && isSessionEnd(tick.m5_time)) {
      for (const entry of entries.values()) {
        if (entry.broker === broker && entry.symbol === tick.symbol) void endEntry(entry, 'session end');
      }
    }
    if (tick.d1_time > 0) {
      const day = dayOfBroker.get(broker);
      dayOfBroker.set(broker, tick.d1_time);
      if (day !== tick.d1_time) {
        for (const entry of entries.values()) {
          if (entry.broker === broker && entry.crossAt < tick.d1_time) void endEntry(entry, 'day end');
        }
      }
    }
    for (const entry of entries.values()) {
      if (entry.broker !== broker || entry.symbol !== tick.symbol || entry.kind !== 'limit' || entry.state !== 'pending') continue;
      if (!limitStillValid(entry.direction, entry.stop, tick.bid, tick.ask)) void endEntry(entry, 'stop touched');
    }
  }
}

// Positions: fills, trades ended by the broker (stop, target) and changes made by hand.
export function syncEnginePositions(broker: string, positions: EnginePosition[], now = Date.now()): void {
  const byTicket = new Map(positions.map(p => [p.ticket, p]));
  for (const entry of entries.values()) {
    if (entry.broker !== broker || entry.ticket === null || entry.ending) continue;
    const position = byTicket.get(entry.ticket);
    if (!position) {
      entry.missingSince ??= now;
      if (now - entry.missingSince >= GONE_MS) void finish(entry, entry.state === 'pending' ? 'order gone' : 'closed by broker');
      continue;
    }
    entry.missingSince = null;
    if (entry.state === 'pending' && position.type <= 1) {
      entry.state = 'open';
      record(entry, 'fill', `Limit filled · ticket ${entry.ticket}`);
      void db.engineEntry.update({ where: { id: entry.id }, data: { state: 'open' } });
    }
    entry.expected ??= { sl: position.sl, tp: position.tp || null };
    if (isManualChange(entry.expected, position)) void finish(entry, 'manual');
  }
  for (const position of positions) {
    const key = `${broker}:${position.ticket}`;
    if (position.magic === undefined || !isEngineMagic(position.magic) || unknownWarned.has(key)) continue;
    if ([...entries.values()].some(e => e.broker === broker && e.ticket === position.ticket)) continue;
    unknownWarned.add(key);
    console.warn(`[ENGINE] ${broker} ${position.symbol} ticket=${position.ticket} has the engine's magic but no entry; left alone`);
  }
}

// Spec 085: whether the engine still manages this ticket (released once changed by hand or ended).
export function isEngineManaged(broker: string, ticket: number): boolean {
  for (const entry of entries.values()) if (entry.broker === broker && entry.ticket === ticket) return true;
  return false;
}

// Restart: the entries not done come back; their stop and target are taken from the account.
export async function loadEngineEntries(): Promise<void> {
  const rows = await db.engineEntry.findMany({ where: { state: { not: 'done' } } });
  for (const row of rows) {
    if (row.ticket === null) {
      await db.engineEntry.update({ where: { id: row.id }, data: { state: 'done', reason: 'lost on restart' } });
      continue;
    }
    entries.set(row.id, {
      id: row.id, broker: row.broker, symbol: row.symbol, crossAt: row.crossAt.getTime(), direction: row.direction as Direction,
      stop: row.stop, ticket: row.ticket, kind: row.kind as LiveEntry['kind'], state: row.state as LiveEntry['state'],
      expected: null, missingSince: null, ending: false, superseded: false,
    });
  }
  console.log(`[ENGINE] ${entries.size} entries reloaded`);
}

export function resetEngineForTests(): void {
  entries.clear();
  dayOfBroker.clear();
  unknownWarned.clear();
  spreads.clear();
}
