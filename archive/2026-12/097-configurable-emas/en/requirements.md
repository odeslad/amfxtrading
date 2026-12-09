# 097 — Configurable EMAs and watchlist recompute

> Status: **closed**
> Epic: [strategies](../../../../epics/strategies/concept.md), candidate specs 2 and 3 (EMAs part)

## Context
The day trading strategy reads three EMA pairs fixed in code: D1 50/200 (D1 state, spec 095), H1 24/48 (trend and zone) and M5 12/24 (signal). The epic decided that they are strategy settings, and that a settings change recomputes the watchlist as a backtest, so its Stats show the strategy with the values in use. Since spec 096 the stored days also mix two touch rules; a recompute aligns them.

## Affected layers
- db · backend · frontend

## User stories
- As the operator, I want to set the fast and slow EMA of D1, H1 and M5 in the strategy settings, so that I can try other periods without a code change.
- As the operator, I want the watchlist and its Stats recomputed with the new periods, so that I can compare settings as a backtest.

## Acceptance criteria
- AC 1. WHEN I open Strategy settings THEN I see the fast and slow EMA of D1, H1 and M5, with today's values as defaults (50/200, 24/48, 12/24).
- AC 2. WHEN I save a fast period equal to or above its slow one, or outside 2–500 THEN the save is refused with a message.
- AC 3. WHEN I save new periods (after the confirmation the panel already asks) THEN the live watchlist, the signal detail, the engine and the D1 state use them from the next M5 close.
- AC 4. WHEN the periods change THEN the stored watchlist days are recomputed with them, as far back as the M5 candles go, and the Stats follow; while it runs, the panel shows that a recompute is in progress.
- AC 5. WHEN the recompute fails halfway THEN the previous stored days stay as they were.
- AC 6. WHEN only the TPs change THEN no recompute runs (the TP is applied when reading).
- AC 7. WHEN the legend and the chart's watchlist notes show the EMAs THEN they show the periods in use.

## Out of scope
- EMA type (SMA) or other indicators.
- Per-variant EMAs (EMAs belong to the strategy).
- Engine Stats of trades already taken: they keep what was traded.
