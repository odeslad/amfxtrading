import { withTarget } from '../../watchlist/watchlistFormat';
import { signalTp, type CaseTps, type D1State, type Side } from '../../strategies/tpCase';
import { summaryOf, type DayTotal, type PairTotal, type StatsSummary } from '../../watchlist/stats/statsMath';

// Spec 083: the engine's figures from its closed trades, and the list's for the same signals.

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
  listD1State?: D1State | null;
  listMfeR: number | null;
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

// The list's R for the trade's signal with the TP of its case (spec 095); 0 when the list has no such signal.
export const listROf = (tps: CaseTps): PickR => trade =>
  withTarget(trade.listR, trade.listMfeR, signalTp(tps, trade.direction as Side, trade.listD1State ?? null)) ?? 0;

function dayTotals(days: string[], trades: EngineStatsTrade[], pick: PickR): DayTotal[] {
  const sums = new Map<string, number>(days.map(day => [day, 0]));
  for (const trade of trades) sums.set(trade.day, (sums.get(trade.day) ?? 0) + pick(trade));
  return [...sums.entries()].map(([day, r]) => ({ day, r: round2(r) })).sort((a, b) => a.day.localeCompare(b.day));
}

function figuresOf(days: DayTotal[], trades: EngineStatsTrade[], pick: PickR): Figures {
  const rs = trades.map(pick);
  return {
    ...summaryOf(days),
    trades: trades.length,
    winRate: trades.length === 0 ? null : Math.round((rs.filter(r => r > 0).length / trades.length) * 100),
    avgPerTrade: trades.length === 0 ? null : round2(rs.reduce((sum, r) => sum + r, 0) / trades.length),
  };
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

export function engineFigures(data: EngineStatsData, tps: CaseTps): EngineFigures {
  const engineR: PickR = trade => trade.r;
  const listR = listROf(tps);
  const days = dayTotals(data.days, data.trades, engineR);
  const listDayTotals = dayTotals(data.days, data.trades, listR);
  return {
    engine: figuresOf(days, data.trades, engineR),
    list: figuresOf(listDayTotals, data.trades, listR),
    days,
    listDays: new Map(listDayTotals.map(d => [d.day, d.r])),
    pairs: pairTotals(data.trades),
    money: moneyByBroker(data.trades),
  };
}
