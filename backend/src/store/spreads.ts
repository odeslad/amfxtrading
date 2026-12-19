interface SpreadBucket {
  minute: number;
  sum: number;
  count: number;
}

const MINUTE_MS = 60_000;
export const SPREAD_WINDOW_MINUTES = 10;

const store = new Map<string, SpreadBucket[]>();

const keyOf = (broker: string, symbol: string): string => `${broker}|${symbol}`;

const dropOld = (buckets: SpreadBucket[], currentMinute: number): void => {
  while (buckets.length > 0 && buckets[0].minute <= currentMinute - SPREAD_WINDOW_MINUTES) buckets.shift();
};

// Spec 109: one sum per minute and pair, so the average of the last 10 minutes costs
// ten additions whatever the tick rate.
export function recordSpread(broker: string, symbol: string, bid: number, ask: number, nowMs: number = Date.now()): void {
  if (!(bid > 0) || !(ask >= bid)) return;
  const minute = Math.floor(nowMs / MINUTE_MS);
  const key = keyOf(broker, symbol);
  const buckets = store.get(key) ?? [];
  if (buckets.length === 0) store.set(key, buckets);
  dropOld(buckets, minute);
  const last = buckets[buckets.length - 1];
  if (last && last.minute === minute) {
    last.sum += ask - bid;
    last.count += 1;
  } else {
    buckets.push({ minute, sum: ask - bid, count: 1 });
  }
}

// Average ask − bid over the last 10 minutes, in price units; null without a tick in that time.
export function averageSpread(broker: string, symbol: string, nowMs: number = Date.now()): number | null {
  const buckets = store.get(keyOf(broker, symbol));
  if (!buckets) return null;
  const minute = Math.floor(nowMs / MINUTE_MS);
  let sum = 0;
  let count = 0;
  for (const bucket of buckets) {
    if (bucket.minute <= minute - SPREAD_WINDOW_MINUTES) continue;
    sum += bucket.sum;
    count += bucket.count;
  }
  return count === 0 ? null : sum / count;
}

// Spec 112: a data provider has no ticks; its spread is the one of the first of these brokers that has one.
export function firstSpread(brokers: readonly string[], symbol: string, nowMs: number = Date.now()): number | null {
  for (const broker of brokers) {
    const spread = averageSpread(broker, symbol, nowMs);
    if (spread !== null) return spread;
  }
  return null;
}

export function clearSpreads(): void {
  store.clear();
}
