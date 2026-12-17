import { db } from '../db/client';
import type { StatsQuery } from '../routes/watchlist-stats';

// Spec 083: the engine's closed trades of a range of signal days. Spec 102: the list's figures are no
// longer joined here; Engine Stats reads them from the watchlist stats.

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

export interface EngineStatsTrade {
  day: string;
  broker: string;
  symbol: string;
  direction: string;
  crossAt: string;
  ticket: number;
  r: number;
  money: number;
}

const isoDay = (time: number): string => new Date(time - (time % DAY_MS)).toISOString().slice(0, 10);
const round2 = (n: number): number => Math.round(n * 100) / 100;

// R = the fill's result in price over the signal's risk, so a worse fill shows as less R.
export function engineStatsTrades(entries: EngineEntryRow[], trades: ClosedTradeRow[]): EngineStatsTrade[] {
  const tradeOf = new Map(trades.map(t => [`${t.broker}:${t.ticket}`, t]));
  const rows: EngineStatsTrade[] = [];
  for (const entry of entries) {
    const trade = entry.ticket === null ? undefined : tradeOf.get(`${entry.broker}:${entry.ticket}`);
    const risk = Math.abs(entry.price - entry.stop);
    if (!trade || entry.ticket === null || !(risk > 0)) continue;
    const move = entry.direction === 'buy' ? trade.closePrice - trade.openPrice : trade.openPrice - trade.closePrice;
    rows.push({
      day: isoDay(entry.crossAt.getTime()), broker: entry.broker, symbol: entry.symbol, direction: entry.direction,
      crossAt: entry.crossAt.toISOString(), ticket: entry.ticket, r: round2(move / risk),
      money: round2(trade.profit + trade.swap + trade.commission),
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
  const trades = await db.trade.findMany({
    where: { ticket: { in: tickets } },
    select: { ticket: true, broker: true, openPrice: true, closePrice: true, profit: true, swap: true, commission: true },
  });
  return { days: days.map(d => d.day.toISOString().slice(0, 10)), trades: engineStatsTrades(entries, trades) };
}
