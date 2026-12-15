# 108 — Candle replay · Design

## Approach

A new desktop-only section, `/backtest`, built in the frontend alone. It reuses the chart component of Charts (`LightweightChart`), which already receives its candles as a prop and has no live feed of its own, and gives it a list of candles cut at the replay instant. The backend and the database do not change: `GET /candles` already serves candles before and after a time.

### The instant

- The replay has one **instant**, shared by every chart. It always sits on a boundary of the step timeframe.
- Showing the instant `T` means: every candle that closed at or before `T` is visible, and a candle that was still open at `T` is visible only up to `T`.
- Forward moves `T` to the close of the next step candle that exists; back moves it to the close of the previous one. Because the move follows the stored candles, weekends and gaps are skipped without special rules.

### What each chart shows

| Chart timeframe | Candles |
|---|---|
| Same as the step | Its stored candles that closed at or before `T` |
| Lower than the step | Its stored candles that closed at or before `T` (several appear per step) |
| Higher than the step | Its stored candles that closed at or before `T`, plus one candle in progress built from the step candles between the start of its period and `T` |

The candle in progress is built from the **step timeframe** candles, not from M5. This keeps a session available as far back as the step timeframe reaches: stepping in H1, the whole H1 history can be used even where there is no M5.

Consequence for the next spec: SL and TP will be checked with M5, so positions will only be possible where M5 history exists. With the default sync target (10 000 candles) M5 covers about seven weeks; Settings › Data can raise it to 50 000 (about eight months).

### Dates

- **History range**: first and last candle of the step timeframe for the broker and pair, read with two requests to `GET /candles` (`after=1&limit=1` and `limit=1`).
- **Specific date**: `T` = that date at the start time, moved to the close of the first step candle at or after it. If that candle is on another day, the date has no candles and the bar says so (AC 8).
- **Random date**: a random instant inside the range; if it falls on a Saturday or Sunday it is drawn again; the date of the first candle after it is used, at the start time.
- The start time and the instant use the same clock as the charts (the fixed shift the chart already applies to candle times).

### Loading candles

- Each chart loads the stored candles of its timeframe before `T` (2 000, and older ones on scroll, as Charts does).
- Ahead of `T`, the section keeps a buffer of step candles (and of each chart timeframe lower than the step), loaded with `after=` in blocks of 2 000 and refilled before it runs out. Stepping forward never waits for the network in normal use.
- Candles later than `T` stay in memory and are never passed to the chart, so they cannot be seen by scrolling or zooming (AC 9).

## Changes by layer

### frontend

New folder `frontend/src/features/backtest/`:

| File | Purpose |
|---|---|
| `BacktestPage.tsx` + `.module.css` | The section: one or two chart slots and the bar; split state and ratio |
| `BacktestBar.tsx` + `.module.css` | Broker, pair, date, random, start time, step, back and forward, current instant, error hint |
| `BacktestChart.tsx` + `.module.css` | One slot: timeframe buttons, moving averages button, split button and the chart, or its empty state |
| `useReplay.ts` | The instant: load a date, random, forward, back, limits, keyboard arrows |
| `useReplayCandles.ts` | Loads and buffers candles per timeframe and returns the list each chart draws |
| `replayCandles.ts` | Pure functions: period start of a timeframe, candle in progress, cut at the instant, random date |
| `replayCandles.test.ts` | Unit tests of the pure functions (`vitest`, like the other frontend tests) |

Existing files touched:

| File | Change |
|---|---|
| `app/Router.tsx` | Route `/backtest` |
| `app/layout/AppLayout.tsx` | Backtest entry in the desktop menu only |
| `shared/ui/icons.tsx` | Icon for the entry |
| `features/chart/LightweightChart.tsx` | Only if needed: keep the view steady when the last candles are removed (back). It already keeps it when candles are added. |
| `features/chart/ChartSlot.tsx` | Move `parseCandles` and the candle types to a shared file so Backtest reuses them |

Reused as they are: `LightweightChart` (without positions, alerts, drawings or context menu), the moving average templates (`averagesFor`), `IndicatorsPanel`, the broker and pair lists of Charts, and the `shared/ui` controls (`Select`, `DateInput`, `Segmented`, `Button`, `IconButton`, `Hint`, `EmptyState`).

Remembered per device (`localStorage`, key `backtest.setup`): broker, pair, start time, step timeframe, timeframe of each chart, split on or off and its ratio.

### backend · db · ea · infra

No changes. No new dependencies.

## Mockup

https://claude.ai/artifact/35a1kfg9RxHNKsGT7BSp7H

| Artboard | Shows |
|---|---|
| 1 · Replay — two charts, same instant | M5 and H1 side by side; forward, back, step and random work in Play mode: the H1 candle in progress grows as M5 advances |
| 2 · No date loaded + date without candles | The empty state of the section and the error of the bar |
| 3 · One chart without history on that date | The right chart with its empty state while the left one keeps working |

No mobile artboards: the section is desktop only.

## Risks

- **Going back in the chart component**: `LightweightChart` was written for candles that are only added. Removing the last ones must not move the view or leave moving averages behind. It is checked first; if it needs a change, the change is small and Charts must behave exactly as before.
- **W1 chart**: a week does not start on a multiple of the timeframe, so the start of the period of a weekly candle in progress is taken from the stored W1 candles, not calculated.
- **Buffer at high steps**: stepping in D1 with a chart in M5 reveals 288 candles per step; the buffer of the lower timeframe is refilled in blocks of 2 000 (about seven steps), so a fast run of presses may wait for a request. Accepted.
- **Random date**: uniform by time, so a day after a holiday is slightly more likely. Accepted.

## Alternatives considered

| Alternative | Why not |
|---|---|
| Build the candle in progress always from M5 | More exact inside the candle, but limits every session to the M5 history (weeks instead of years) |
| A backend route that returns the candles "as of" an instant, already aggregated | Less logic in the frontend, but a round trip per step and a new route for something the current one already serves |
| Reuse `ChartSlot` with flags to switch off the live parts | `ChartSlot` is bound to ticks, positions, alerts and drawings; a small slot of its own is cleaner than a dozen flags |
