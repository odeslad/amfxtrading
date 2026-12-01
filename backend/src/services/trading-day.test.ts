import { describe, it, expect } from 'vitest';
import { tradingDayAt } from './trading-day';

const at = (iso: string): string[] => {
  const { start, day } = tradingDayAt(Date.parse(iso));
  return [new Date(start).toISOString().slice(0, 16), day.toISOString().slice(0, 10)];
};

describe('tradingDayAt', () => {
  it('starts at 23:00 Madrid in winter and summer', () => {
    expect(at('2026-12-01T21:59:59Z')).toEqual(['2026-11-30T22:00', '2026-12-01']);
    expect(at('2026-12-01T22:00:00Z')).toEqual(['2026-12-01T22:00', '2026-12-02']);
    expect(at('2026-07-01T20:59:59Z')).toEqual(['2026-06-30T21:00', '2026-07-01']);
    expect(at('2026-07-01T21:00:00Z')).toEqual(['2026-07-01T21:00', '2026-07-02']);
  });

  it('keeps 23:00 on the days the clock changes', () => {
    expect(at('2026-10-25T12:00:00Z')).toEqual(['2026-10-24T21:00', '2026-10-25']);
    expect(at('2026-10-25T22:00:00Z')).toEqual(['2026-10-25T22:00', '2026-10-26']);
    expect(at('2027-03-28T12:00:00Z')).toEqual(['2027-03-27T22:00', '2027-03-28']);
    expect(at('2027-03-28T21:00:00Z')).toEqual(['2027-03-28T21:00', '2027-03-29']);
  });

  it('crosses the year', () => {
    expect(at('2026-12-31T22:30:00Z')).toEqual(['2026-12-31T22:00', '2027-01-01']);
  });
});
