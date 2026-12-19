# 113 — Drawings that hold their place across the weekend · Design

## Approach

The two conversions between bar position and time leave the `DrawingTools` class and become pure functions in a new module, where they can be tested without a canvas. Inside the loaded candles they work as today. Ahead of the last candle they stop using the distance between the last two candles and use a **bar calendar**: bars of the timeframe's length, none between Saturday 00:00 and Monday 00:00.

No dependency, no backend change, no change to the stored format of drawings.

## What was checked before designing

- **Where the times of a week start and end.** The chart's candle times are the stored ones (broker clock kept as UTC). In production the stored week of FTMO starts on Monday at 00:00 (first H1 of 9 March 2026) and the candles built for spec 112 have none on a Saturday or Sunday in twelve years. So the weekend is exactly Saturday 00:00 to Monday 00:00 in those times, the same rule `isHiddenWeekendBar` uses to hide weekend bars.
- **Who calls the conversions.** Only `DrawingTools`: `setCandleIndex` (every change of candles, twice in `LightweightChart.tsx`), `getPersisted` and `loadPersisted`. Charts and Backtest both draw with `LightweightChart`, so one change covers both.

## Frontend

### `features/chart/barCalendar.ts` (new, pure, tested)

- `barSeconds(candles)` — the length of one bar: the smallest positive distance between consecutive candles among the last 200. A weekend, a holiday or missing hours between the last two candles no longer change it. `null` with fewer than two candles.
- `tradingSeconds(time)` and `fromTradingSeconds(seconds)` — a clock that stops from Saturday 00:00 to Monday 00:00: five days of trading time per week. A time inside a weekend counts as its Monday 00:00.
- `positionToTime(candles, bar, position)` and `timeToPosition(candles, bar, time)` — today's `logicalToTime` and `timeToLogical`, with one difference ahead of the last candle:
  - weekly chart (bar of 7 days or more): `last time + bars × bar`, as today but with the bar length above;
  - any other: the bars ahead are counted on the trading clock, so the bar after Friday's last one is Monday 00:00.
  - Inside the candles and before the first one: unchanged.

A point *n* bars ahead of the last candle therefore keeps the same position when candles are added (AC 1), when the candle added is Monday's first (AC 2), and ends on the candle *n* bars later if the week opens on Monday at 00:00 (AC 3).

### `features/chart/DrawingTools.ts`

- `logicalToTime` and `timeToLogical` call the module; the search loops leave the class.
- `setCandleIndex` computes the bar length once for the new candles; the drawings are still turned into times with the old candles (and their bar length) and back with the new ones.

Nothing else changes: the drawing code, the stored format, `LightweightChart`, Backtest.

## Mockup

None: nothing visible changes (no control, colour or text). Agreed with the user when the spec was opened.

## Old drawings

A drawing stored with a point ahead of the last candle carries a time worked out with the old count. Read with the calendar it may fall a few bars from where it was seen (a time inside a weekend lands on Monday 00:00). It happens once; saved again, it holds. No migration.

## Files

| Layer | File |
|---|---|
| frontend | `src/features/chart/barCalendar.ts` + test (new) · `src/features/chart/DrawingTools.ts` |
| repo | `.claude/CLAUDE.md` (a line in the Backtest section) |

## Risks

- **A broker whose week does not open on Monday 00:00 of its clock.** A point ahead would land off by the difference, once per weekend crossed. All brokers connected today use that clock.
- **Charts.** The code is shared and Charts has no test of drawings on screen; the validation includes drawing a line ahead in Charts and reloading.
- **Rounding.** Times are rounded to the second on each conversion, as today; on a 5 minute chart that is at most a third of one percent of a bar per step and it does not add up in one direction.
