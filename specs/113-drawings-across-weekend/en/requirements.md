# 113 — Drawings that hold their place across the weekend

> Status: **draft**

## Context

A drawing (line, rectangle, Fibonacci, marker, symbol, text) is kept on the chart by bar position and stored by time and price. Each time the candles of the chart change, every drawing is turned into times with the old candles and back into positions with the new ones (`DrawingTools.setCandleIndex`). In Backtest that happens on every step.

A point **ahead of the last candle** has no candle under it, so its time is worked out by assuming the candles go on at the pace of the last two (`logicalToTime` and `timeToLogical` in `frontend/src/features/chart/DrawingTools.ts`). Two things go wrong when the weekend is crossed:

- When the first candle of Monday appears, the last two candles are Friday's and Monday's, more than two days apart. That distance is taken as the length of one candle, the point is placed with it and, on the next step, stored in the wrong place. It does not come back.
- The time of a point ahead counts Saturday and Sunday as if they had candles. Once the weekend is behind, that time belongs to a real candle further left than where the point was drawn.

The user sees it in Backtest: stepping into a weekend with lines drawn ahead, the end of the line jumps to another place of the chart. The same code draws in Charts, where it would happen each Monday to a line that reaches ahead.

## Affected layers

- frontend

## User stories

- As the operator, I want a line drawn ahead of the price to stay on the same candles when the weekend passes, so that the trend lines and channels I project keep meaning what I drew.

## Acceptance criteria

- AC 1. WHEN a point of a drawing is ahead of the last candle and the chart receives new candles of the same week THEN the point stays on the same bar position.
- AC 2. WHEN the chart receives the first candle after a weekend THEN every point ahead of the last candle stays on the same bar position it had before that candle (no jump), in M5, M15, H1, H4 and D1.
- AC 3. WHEN a point is drawn a number of bars ahead of the last candle and the candles reach it THEN it lies on the candle that many bars after the one it was drawn from, with a weekend in between or without it, as long as the market opens on Monday at its usual hour.
- AC 4. WHEN the chart is weekly (W1) THEN points ahead keep one bar per week, weekends not skipped.
- AC 5. WHEN the last two candles are further apart than one bar (weekend, holiday, missing hours) THEN the length of a bar is still the one of the timeframe.
- AC 6. WHEN a drawing has all its points on existing candles THEN it is placed exactly as today.
- AC 7. WHEN a drawing stored before this change is loaded THEN it loads without error; a point stored ahead of the last candle may land a few bars from where it was seen, once.
- AC 8. The behaviour is the same in Charts and in Backtest (one implementation).

## Out of scope

- Holidays and other closures inside the week: a point ahead crossing one still shifts by the candles that are missing.
- The first hours of the week that the `forextester` history lacks until June 2026 (spec 112): a point ahead lands that many bars off on those Mondays.
- Points before the first loaded candle.
- Any change to the stored format of drawings or to the backend.
- Anything visible: no control, colour or text changes, so no mockup.
