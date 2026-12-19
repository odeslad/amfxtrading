# 104 — A State EA that keeps its pace

> Status: **draft**
> Origin: [101-news-load](../../../archive/2026-12/101-news-load/en/verification.md) — the news freeze is in the State EA.

## Context

During news releases the app freezes: accounts turn grey and the charts lose their price while MT4 keeps running smoothly. Spec 101 measured it: the backend reads the pipe without delay, and on the 2026-12-09 20:00 release the State EA logged no pipe write timeout, so it simply stopped sending. Even in calm the State EA (`HttpBridgeState` v3.18) sends about 280 tick batches a minute instead of 600, 38–56 position and account messages instead of 60, and goes silent for 2–7 s every minute.

The cause is its single 100 ms timer. Each pass reads about 390 values from MT4 (price plus the open, high, low and time of six timeframes for 15 pairs) and builds the message by string concatenation. Once a minute the same pass also rewrites 90 candle files of 100 bars, `history.json`, `positions.json` and checks the broker's symbol list. A pass that takes longer than 100 ms makes MT4 skip the next ones, so under load the EA falls silent.

This spec makes each pass light and constant, whatever the tick volume, without changing what the backend receives.

## Affected layers

- ea

## User stories

- As a trader, I want prices, positions and accounts to keep updating during a news release, so that I can act on what I see.
- As the operator, I want the EA to tell me when a pass runs slow, so that a new freeze can be traced without guessing.

## Acceptance criteria

- AC 1. WHEN the State EA runs a 100 ms pass THEN it reads only each pair's price from MT4; it keeps the open, high and low of every timeframe's current candle itself from those prices, and reads the candle from MT4 only when a new candle starts or once a second to correct it.
- AC 2. WHEN the EA sends a tick batch THEN the message has the same fields and format as today, so the backend needs no change.
- AC 3. WHEN the per-minute file work is due THEN it is done in small pieces, at most one candle file per pass; each file keeps its last 100 bars, so the backend can still fill a gap after an outage.
- AC 4. WHEN the account history has not changed THEN `history.json` is not rewritten; it is written when the number of history orders changes, as today, and once at start.
- AC 5. WHEN the EA runs THEN it no longer writes `positions.json` (nothing reads it).
- AC 6. WHEN a pass takes longer than 300 ms THEN the EA logs its duration in the Experts tab, at most one line every 10 s.
- AC 7. WHEN the new EA runs in production with the market calm THEN the load meter (`pipe_samples`) shows close to 600 tick batches and 60 positions and accounts per minute for every broker, and no silence longer than 1 s.
- AC 8. WHEN the next news release comes THEN prices, positions and accounts keep updating in the app.

## Out of scope

- The Commands EA (`HttpBridgeCommands`).
- Any backend or frontend change.
- Sending only the pairs whose price changed.
- Moving the file work to a third EA (possible later if AC 7 still shows slow passes caused by the files).
- The full candle history written at start and the manual candle sync (spec 049): unchanged.
