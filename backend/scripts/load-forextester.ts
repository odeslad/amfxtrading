import * as fs from 'fs';
import * as path from 'path';
import { chunks } from '../src/services/chunk';
import { aggregate, parseLine, toStoredTime, type BuiltTimeframe, type ProviderCandle } from '../src/services/forextester';

// Spec 112: loads the Forex Tester history as the broker `forextester`, used only by Backtest.
// Usage: npx tsx scripts/load-forextester.ts [folder] [--dry-run]

const BROKER = 'forextester';
const DEFAULT_FOLDER = path.resolve(__dirname, '../../data/forextester/five');
const FILE_TIMEFRAMES = [['5m', 'M5'], ['15m', 'M15'], ['1h', 'H1']] as const;
const BUILT_TIMEFRAMES: BuiltTimeframe[] = ['H4', 'D1', 'W1'];
const TRANSACTION_TIMEOUT_MS = 15 * 60_000;

interface PairCandles {
  symbol: string;
  timeframes: [timeframe: string, candles: ProviderCandle[]][];
}

const fileOf = (folder: string, pair: string, suffix: string): string => path.join(folder, `${pair}_${suffix}.csv`);

function pairsIn(folder: string): string[] {
  const pairs = new Set<string>();
  for (const name of fs.readdirSync(folder)) {
    const match = /^([a-z0-9]+)_(5m|15m|1h)\.csv$/i.exec(name);
    if (match) pairs.add(match[1].toLowerCase());
  }
  return [...pairs].sort();
}

// The candles of one file in stored time. Any line that is not a candle of that pair stops the load.
function readFile(file: string, symbol: string): ProviderCandle[] {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const candles: ProviderCandle[] = [];
  lines.forEach((line, index) => {
    if (index === 0 || (index === lines.length - 1 && line.trim() === '')) return;
    try {
      const parsed = parseLine(line);
      if (parsed.symbol !== symbol) throw new Error(`ticker ${parsed.symbol} in a file of ${symbol}`);
      const time = toStoredTime(parsed.time);
      const last = candles[candles.length - 1];
      if (last && time <= last.time) throw new Error('time not after the previous line');
      candles.push({ time, open: parsed.open, high: parsed.high, low: parsed.low, close: parsed.close });
    } catch (err) {
      throw new Error(`${file} line ${index + 1}: ${err instanceof Error ? err.message : String(err)}`, { cause: err });
    }
  });
  if (candles.length === 0) throw new Error(`${file}: no candles`);
  return candles;
}

function readPair(folder: string, pair: string): PairCandles {
  const symbol = pair.toUpperCase();
  const missing = FILE_TIMEFRAMES.map(([suffix]) => fileOf(folder, pair, suffix)).filter(file => !fs.existsSync(file));
  if (missing.length > 0) throw new Error(`Missing ${missing.join(', ')}`);
  const read = FILE_TIMEFRAMES.map(([suffix, timeframe]): [string, ProviderCandle[]] => [timeframe, readFile(fileOf(folder, pair, suffix), symbol)]);
  const h1 = read[read.length - 1][1];
  const built = BUILT_TIMEFRAMES.map((timeframe): [string, ProviderCandle[]] => [timeframe, aggregate(h1, timeframe)]);
  return { symbol, timeframes: [...read, ...built] };
}

const stamp = (ms: number): string => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');

function report({ symbol, timeframes }: PairCandles): void {
  console.log(`\n${symbol}`);
  for (const [timeframe, candles] of timeframes) {
    console.log(`  ${timeframe.padEnd(3)} ${String(candles.length).padStart(7)} candles   ${stamp(candles[0].time)} → ${stamp(candles[candles.length - 1].time)}`);
  }
}

async function store(pairs: PairCandles[]): Promise<void> {
  const { db } = await import('../src/db/client');
  try {
    for (const { symbol, timeframes } of pairs) {
      await db.$transaction(async tx => {
        await tx.candle.deleteMany({ where: { broker: BROKER, symbol } });
        for (const [timeframe, candles] of timeframes) {
          const rows = candles.map(c => ({ broker: BROKER, symbol, timeframe, time: new Date(c.time), open: c.open, high: c.high, low: c.low, close: c.close }));
          for (const batch of chunks(rows)) await tx.candle.createMany({ data: batch });
          console.log(`  ${symbol} ${timeframe} stored`);
        }
      }, { timeout: TRANSACTION_TIMEOUT_MS, maxWait: 30_000 });
    }
  } finally {
    await db.$disconnect();
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const folder = path.resolve(args.find(arg => !arg.startsWith('--')) ?? DEFAULT_FOLDER);
  if (!fs.existsSync(folder)) throw new Error(`Missing folder ${folder}`);
  const names = pairsIn(folder);
  if (names.length === 0) throw new Error(`No <pair>_5m.csv, <pair>_15m.csv or <pair>_1h.csv in ${folder}`);

  // Everything is read and checked before the first write.
  const pairs = names.map(pair => readPair(folder, pair));
  pairs.forEach(report);
  if (dryRun) {
    console.log('\nDry run: nothing written.');
    return;
  }
  console.log(`\nStoring as broker "${BROKER}"...`);
  await store(pairs);
  console.log('Done.');
}

main().catch(err => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
