import { db } from '../db/client';
import type { StatsQuery } from '../routes/watchlist-stats';

// Spec 083: the engine's closed trades of a range of signal days, with the list's result for the same signal.

const DAY_MS = 86_400_000;

export interface EngineEntryRow {
  broker: string;
  symbol: string;
  crossAt: Date;
  direction: string;
  price: number;
  stop: number;
  ticket: number | null;
}

export interface ClosedTradeRow {
  ticket: number;
  broker: string;
  openPrice: number;
  closePrice: number;
  profit: number;
  swap: number;
  commission: number;
}

export interface ListSignalRow {
  broker: string;
  symbol: string;
  crossAt: Date;
  r: number;
  mfeR: number | null;
  direction: string | null;
  d1State: string | null;
}

export interface EngineStatsTrade {
  day: string;
  broker: string;
  symbol: string;
  direction: string;
  crossAt: string;
  ticket: number;
  r: number;
  money: number;
  listR: number | null;
  listMfeR: number | null;
  listD1State: string | null;   // spec 095: with the direction, picks the TP the list applies
}

const isoDay = (time: number): string => new Date(time - (time % DAY_MS)).toISOString().slice(0, 10);
const round2 = (n: number): number => Math.round(n * 100) / 100;
const signalKey = (broker: string, symbol: string, crossAt: Date): string => `${broker}:${symbol}:${crossAt.getTime()}`;

// R = the fill's result in price over the signal's risk, so a worse fill shows as less R.
export function engineStatsTrades(entries: EngineEntryRow[], trades: ClosedTradeRow[], signals: ListSignalRow[]): EngineStatsTrade[] {
  const tradeOf = new Map(trades.map(t => [`${t.broker}:${t.ticket}`, t]));
  const listOf = new Map(signals.map(s => [signalKey(s.broker, s.symbol, s.crossAt), s]));
  const rows: EngineStatsTrade[] = [];
  for (const entry of entries) {
    const trade = entry.ticket === null ? undefined : tradeOf.get(`${entry.broker}:${entry.ticket}`);
    const risk = Math.abs(entry.price - entry.stop);
    if (!trade || entry.ticket === null || !(risk > 0)) continue;
    const move = entry.direction === 'buy' ? trade.closePrice - trade.openPrice : trade.openPrice - trade.closePrice;
    const list = listOf.get(signalKey(entry.broker, entry.symbol, entry.crossAt));
    rows.push({
      day: isoDay(entry.crossAt.getTime()), broker: entry.broker, symbol: entry.symbol, direction: entry.direction,
      crossAt: entry.crossAt.toISOString(), ticket: entry.ticket, r: round2(move / risk),
      money: round2(trade.profit + trade.swap + trade.commission), listR: list?.r ?? null, listMfeR: list?.mfeR ?? null, listD1State: list?.d1State ?? null,
    });
  }
  return rows.sort((a, b) => a.crossAt.localeCompare(b.crossAt));
}

export async function getEngineStats({ from, to, broker }: StatsQuery) {
  const range = { gte: new Date(from), lt: new Date(to + DAY_MS) };
  const where = { crossAt: range, ticket: { not: null }, ...(broker ? { broker } : {}) };
  const [days, entries] = await Promise.all([
    db.watchlistDay.findMany({ where: { day: { gte: new Date(from), lte: new Date(to) } }, select: { day: true }, orderBy: { day: 'asc' } }),
    db.engineEntry.findMany({ where, select: { broker: true, symbol: true, crossAt: true, direction: true, price: true, stop: true, ticket: true } }),
  ]);
  const tickets = entries.flatMap(e => (e.ticket === null ? [] : [e.ticket]));
  const [trades, signals] = await Promise.all([
    db.trade.findMany({
      where: { ticket: { in: tickets } },
      select: { ticket: true, broker: true, openPrice: true, closePrice: true, profit: true, swap: true, commission: true },
    }),
    db.watchlistDaySignal.findMany({
      where: { crossAt: { in: entries.map(e => e.crossAt) }, ...(broker ? { broker } : {}) },
      select: { broker: true, symbol: true, crossAt: true, r: true, mfeR: true, direction: true, d1State: true },
    }),
  ]);
  return { days: days.map(d => d.day.toISOString().slice(0, 10)), trades: engineStatsTrades(entries, trades, signals) };
}
