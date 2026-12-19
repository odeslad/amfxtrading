// Spec 112: Forex Tester history as a data provider of Backtest. The files come in GMT;
// stored candles carry the brokers' wall clock (GMT+2, GMT+3 while New York is on daylight time).

export interface ProviderCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface ProviderLine extends ProviderCandle {
  symbol: string;
}

export type BuiltTimeframe = 'H4' | 'D1' | 'W1';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const COLUMNS = 8;
const SUNDAY = 0;

const nthSundayOfMonth = (year: number, month: number, nth: number): number => {
  const firstDay = new Date(Date.UTC(year, month, 1)).getUTCDay();
  return 1 + ((7 - firstDay) % 7) + (nth - 1) * 7;
};

// New York daylight time: second Sunday of March 02:00 EST to first Sunday of November 02:00 EDT.
const usDaylightStart = (year: number): number => Date.UTC(year, 2, nthSundayOfMonth(year, 2, 2), 7);
const usDaylightEnd = (year: number): number => Date.UTC(year, 10, nthSundayOfMonth(year, 10, 1), 6);

export function brokerOffsetHours(gmtMs: number): number {
  const year = new Date(gmtMs).getUTCFullYear();
  return gmtMs >= usDaylightStart(year) && gmtMs < usDaylightEnd(year) ? 3 : 2;
}

export const toStoredTime = (gmtMs: number): number => gmtMs + brokerOffsetHours(gmtMs) * HOUR_MS;

const parseGmt = (date: string, time: string): number => {
  if (!/^\d{8}$/.test(date) || !/^\d{4}$/.test(time)) return NaN;
  const [year, month, day] = [Number(date.slice(0, 4)), Number(date.slice(4, 6)), Number(date.slice(6, 8))];
  const [hour, minute] = [Number(time.slice(0, 2)), Number(time.slice(2, 4))];
  if (hour > 23 || minute > 59) return NaN;
  const ms = Date.UTC(year, month - 1, day, hour, minute);
  const back = new Date(ms);
  return back.getUTCMonth() === month - 1 && back.getUTCDate() === day ? ms : NaN;
};

const parsePrice = (text: string): number => (/^\d+(\.\d+)?$/.test(text) ? Number(text) : NaN);

// One candle line: `EURUSD,20150101,2200,1.21038,1.21059,1.21036,1.21043,78850000`, time in GMT.
export function parseLine(line: string): ProviderLine {
  const parts = line.trim().split(',');
  if (parts.length !== COLUMNS) throw new Error(`expected ${COLUMNS} columns, found ${parts.length}`);
  const [symbol, date, clock, ...prices] = parts;
  if (!/^[A-Za-z0-9]+$/.test(symbol)) throw new Error(`bad ticker "${symbol}"`);
  const time = parseGmt(date, clock);
  if (Number.isNaN(time)) throw new Error(`bad date or time "${date} ${clock}"`);
  const [open, high, low, close] = prices.slice(0, 4).map(parsePrice);
  if ([open, high, low, close].some(price => !(price > 0))) throw new Error('bad price');
  if (high < low || high < open || high < close || low > open || low > close) throw new Error('high and low do not contain the candle');
  return { symbol: symbol.toUpperCase(), time, open, high, low, close };
}

const startOfDay = (storedMs: number): number => Math.floor(storedMs / DAY_MS) * DAY_MS;

const groupStart: Record<BuiltTimeframe, (storedMs: number) => number> = {
  H4: storedMs => Math.floor(storedMs / (4 * HOUR_MS)) * 4 * HOUR_MS,
  D1: startOfDay,
  // The brokers store a week on the Sunday at 00:00 before its Monday.
  W1: storedMs => startOfDay(storedMs) - ((new Date(storedMs).getUTCDay() - SUNDAY + 7) % 7) * DAY_MS,
};

// H4, D1 and W1 from H1 candles in stored time, in time order. A group is kept whatever its hours.
export function aggregate(h1: readonly ProviderCandle[], timeframe: BuiltTimeframe): ProviderCandle[] {
  const startOf = groupStart[timeframe];
  const built: ProviderCandle[] = [];
  for (const candle of h1) {
    const time = startOf(candle.time);
    const last = built[built.length - 1];
    if (last && last.time === time) {
      last.high = Math.max(last.high, candle.high);
      last.low = Math.min(last.low, candle.low);
      last.close = candle.close;
    } else {
      if (last && time < last.time) throw new Error('candles out of time order');
      built.push({ time, open: candle.open, high: candle.high, low: candle.low, close: candle.close });
    }
  }
  return built;
}
