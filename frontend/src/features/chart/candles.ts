export interface RawCandle {
  openTime: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export const TF_SECONDS: Record<string, number> = { M5: 300, M15: 900, H1: 3600, H4: 14400, D1: 86400, W1: 604800 };

// Candle times come 1h ahead of broker time; shift only the displayed labels.
export const DISPLAY_TIME_SHIFT_SEC = 3600;

// Spec 091: MT4's weekly bar opens on Sunday, so W1 keeps its weekend times.
export const isHiddenWeekendBar = (timeSec: number, timeframe: string): boolean => {
  if (timeframe === 'W1') return false;
  const d = new Date(timeSec * 1000).getUTCDay();
  return d === 0 || d === 6;
};

export const parseCandles = (data: RawCandle[]): Candle[] => {
  const parsed = data.map(c => ({
    time: Math.floor(new Date(c.openTime).getTime() / 1000),
    open: c.open,
    high: c.high,
    low: c.low,
    close: c.close,
  }));
  parsed.sort((a, b) => a.time - b.time);
  return parsed;
};
