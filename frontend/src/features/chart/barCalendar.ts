// Spec 113: where a point ahead of the last candle sits. Bars are counted on a clock that stops
// from Saturday 00:00 to Monday 00:00 (candle times), so a weekend adds no bars.

interface TimedBar {
  time: number;
}

const DAY = 86400;
const WEEK = 7 * DAY;
const TRADING_WEEK = 5 * DAY;
// 5 Jan 1970, the first Monday 00:00 after the epoch.
const FIRST_MONDAY = 4 * DAY;
const BAR_SAMPLE = 200;

export const barSeconds = (candles: TimedBar[]): number | null => {
  let smallest: number | null = null;
  const from = Math.max(1, candles.length - BAR_SAMPLE);
  for (let i = from; i < candles.length; i++) {
    const gap = candles[i].time - candles[i - 1].time;
    if (gap > 0 && (smallest === null || gap < smallest)) smallest = gap;
  }
  return smallest;
};

export const tradingSeconds = (time: number): number => {
  const sinceMonday = time - FIRST_MONDAY;
  const week = Math.floor(sinceMonday / WEEK);
  const inWeek = sinceMonday - week * WEEK;
  return inWeek >= TRADING_WEEK ? (week + 1) * TRADING_WEEK : week * TRADING_WEEK + inWeek;
};

export const fromTradingSeconds = (seconds: number): number => {
  const week = Math.floor(seconds / TRADING_WEEK);
  return FIRST_MONDAY + week * WEEK + (seconds - week * TRADING_WEEK);
};

const skipsWeekends = (bar: number): boolean => bar < WEEK;

export const positionToTime = (candles: TimedBar[], bar: number | null, position: number): number | null => {
  if (candles.length < 2 || bar === null) return null;
  const last = candles.length - 1;
  const index = Math.floor(position);
  if (index >= 0 && index < last) {
    const gap = candles[index + 1].time - candles[index].time;
    return Math.round(candles[index].time + (position - index) * gap);
  }
  if (index < 0) return Math.round(candles[0].time + position * (candles[1].time - candles[0].time));
  const ahead = (position - last) * bar;
  if (!skipsWeekends(bar)) return Math.round(candles[last].time + ahead);
  return Math.round(fromTradingSeconds(tradingSeconds(candles[last].time) + ahead));
};

export const timeToPosition = (candles: TimedBar[], bar: number | null, time: number): number | null => {
  if (candles.length < 2 || bar === null) return null;
  const last = candles.length - 1;
  const lastTime = candles[last].time;
  if (time > lastTime) {
    const ahead = skipsWeekends(bar) ? tradingSeconds(time) - tradingSeconds(lastTime) : time - lastTime;
    return last + ahead / bar;
  }
  if (time < candles[0].time) return (time - candles[0].time) / (candles[1].time - candles[0].time);
  let lo = 0;
  let hi = last;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (candles[mid].time <= time) lo = mid;
    else hi = mid;
  }
  if (candles[hi].time === time) return hi;
  const gap = candles[hi].time - candles[lo].time;
  if (gap === 0) return lo;
  return lo + (time - candles[lo].time) / gap;
};
