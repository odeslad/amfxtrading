import { describe, expect, it } from 'vitest';
import { inPause } from './strategyRules';

// The candles' clock: midnight UTC of a day is 23:00 Madrid.
const at = (madridHour: number, minute = 0): string => {
  const sinceDayStart = ((madridHour - 23 + 24) % 24) * 60 + minute;
  return new Date(Date.UTC(2026, 11, 8) + sinceDayStart * 60_000).toISOString();
};

describe('inPause (spec 093, the engine\'s opening hours)', () => {
  const pauseFrom = 22 * 60 + 45;
  const pauseTo = 60;

  it('lets through the signals between the end and the start of the pause', () => {
    expect(inPause(at(1), pauseFrom, pauseTo)).toBe(false);
    expect(inPause(at(9, 30), pauseFrom, pauseTo)).toBe(false);
    expect(inPause(at(22, 40), pauseFrom, pauseTo)).toBe(false);
  });

  it('skips the signals inside the pause', () => {
    expect(inPause(at(23), pauseFrom, pauseTo)).toBe(true);
    expect(inPause(at(0, 30), pauseFrom, pauseTo)).toBe(true);
    expect(inPause(at(22, 45), pauseFrom, pauseTo)).toBe(true);
  });

  it('follows a later pause end', () => {
    expect(inPause(at(1, 30), pauseFrom, 120)).toBe(true);
    expect(inPause(at(2), pauseFrom, 120)).toBe(false);
  });
});
