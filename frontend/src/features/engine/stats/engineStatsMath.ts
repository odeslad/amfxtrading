import { dayTotals as listDayTotalsOf, signalRs, summaryOf, type DayTotal, type PairTotal, type StatsFilter, type StatsSignal, type StatsSummary } from '../../watchlist/stats/statsMath';

// Spec 083: the engine's figures from its closed trades.
// Spec 102: the list's figures are the watchlist's for each account's broker and variant, not the result of the same trades.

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

// The stored signals of one account's broker under its variant, with the filter its desk reads them with.
export interface ListDesk {
  signals: StatsSignal[];
  filter: StatsFilter;
}

export interface EngineStatsData {
  days: string[];
  trades: EngineStatsTrade[];
}

export interface Figures extends StatsSummary {
  trades: number;
  winRate: number | null;
  avgPerTrade: number | null;
}

export interface EngineFigures {
  engine: Figures;
  list: Figures;
  days: DayTotal[];
  listDays: Map<string, number>;
  pairs: PairTotal[];
  money: { broker: string; money: number }[];
}

type PickR = (trade: EngineStatsTrade) => number;

const round2 = (value: number): number => Math.round(value * 100) / 100;

function dayTotals(days: string[], trades: EngineStatsTrade[], pick: PickR): DayTotal[] {
  const sums = new Map<string, number>(days.map(day => [day, 0]));
  for (const trade of trades) sums.set(trade.day, (sums.get(trade.day) ?? 0) + pick(trade));
  return [...sums.entries()].map(([day, r]) => ({ day, r: round2(r) })).sort((a, b) => a.day.localeCompare(b.day));
}

function figuresOf(days: DayTotal[], rs: number[]): Figures {
  return {
    ...summaryOf(days),
    trades: rs.length,
    winRate: rs.length === 0 ? null : Math.round((rs.filter(r => r > 0).length / rs.length) * 100),
    avgPerTrade: rs.length === 0 ? null : round2(rs.reduce((sum, r) => sum + r, 0) / rs.length),
  };
}

// Each desk's day totals as the Watchlist stats give them, added day by day.
function listDayTotals(days: string[], desks: ListDesk[]): DayTotal[] {
  const sums = new Map<string, number>(days.map(day => [day, 0]));
  for (const { signals, filter } of desks) {
    for (const { day, r } of listDayTotalsOf({ days, signals }, filter)) sums.set(day, (sums.get(day) ?? 0) + r);
  }
  return [...sums.entries()].map(([day, r]) => ({ day, r: round2(r) })).sort((a, b) => a.day.localeCompare(b.day));
}

function pairTotals(trades: EngineStatsTrade[]): PairTotal[] {
  const sums = new Map<string, PairTotal>();
  for (const trade of trades) {
    const key = `${trade.broker}|${trade.symbol}`;
    const pair = sums.get(key) ?? { broker: trade.broker, symbol: trade.symbol, r: 0 };
    sums.set(key, { ...pair, r: pair.r + trade.r });
  }
  return [...sums.values()].map(p => ({ ...p, r: round2(p.r) })).sort((a, b) => b.r - a.r || a.symbol.localeCompare(b.symbol));
}

function moneyByBroker(trades: EngineStatsTrade[]): { broker: string; money: number }[] {
  const sums = new Map<string, number>();
  for (const trade of trades) sums.set(trade.broker, (sums.get(trade.broker) ?? 0) + trade.money);
  return [...sums.entries()].map(([broker, money]) => ({ broker, money: round2(money) })).sort((a, b) => a.broker.localeCompare(b.broker));
}

export function engineFigures(data: EngineStatsData, desks: ListDesk[]): EngineFigures {
  const engineR: PickR = trade => trade.r;
  const days = dayTotals(data.days, data.trades, engineR);
  const listDays = listDayTotals(data.days, desks);
  return {
    engine: figuresOf(days, data.trades.map(engineR)),
    list: figuresOf(listDays, desks.flatMap(desk => signalRs(desk.signals.filter(s => data.days.includes(s.day)), desk.filter))),
    days,
    listDays: new Map(listDays.map(d => [d.day, d.r])),
    pairs: pairTotals(data.trades),
    money: moneyByBroker(data.trades),
  };
}
