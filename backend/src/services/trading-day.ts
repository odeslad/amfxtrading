// Spec 068: the trading day of every account starts at 23:00 Europe/Madrid.

export interface TradingDay {
  start: number; // UTC instant
  day: Date;     // Madrid calendar day it ends on, as a UTC midnight
}

const HOUR_MS = 3_600_000;

const madridFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid', hourCycle: 'h23',
  year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
});

function madridWallMs(ms: number): number {
  const parts = Object.fromEntries(madridFormat.formatToParts(ms).map(p => [p.type, Number(p.value)]));
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}

export function tradingDayAt(nowMs: number): TradingDay {
  const day = new Date(madridWallMs(nowMs) + HOUR_MS);
  day.setUTCHours(0, 0, 0, 0);
  const wallStart = day.getTime() - HOUR_MS;
  // Clock changes happen at 01:00 UTC, never near 23:00 Madrid.
  return { start: wallStart - (madridWallMs(wallStart) - wallStart), day };
}
