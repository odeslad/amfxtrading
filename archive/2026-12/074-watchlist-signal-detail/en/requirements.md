# 074 — Watchlist: signal detail of a pair on a day

> Status: **closed**
> Follows: [073 — Watchlist](../../073-watchlist/en/requirements.md)

## Context
The watchlist (spec 073) shows, for today, each pair that pulled back into the H1 zone, with its signal count and the R, 1R, pips and MFE of its last signal. To study how a pair's signals develop through a day, the trader needs every signal of that pair, not only the last one, and for any day, not only today. Because the watchlist is rebuilt from the stored candles, any past day can be replayed the same way.

## Affected layers
- backend (replays one pair on one day and returns all its signals)
- frontend (detail panel under the list)

## User stories
- As a trader, I want to open the detail of a pair from the watchlist, so that I can see all its signals of the day.
- As a trader, I want to pick another day, broker and pair, so that I can study past days and pairs that are not in today's list.

## Acceptance criteria
- AC 1. WHEN I press the detail button next to a pair's symbol in the watchlist THEN a detail panel opens under the list for that broker, pair and today.
- AC 2. WHEN the detail is open THEN it has its own day (date picker, default today), broker and pair selectors; the row button only fills them.
- AC 3. WHEN a day, broker and pair are chosen THEN the detail shows, at the top, whether the pair joined the watchlist that day, at what time and in which direction, or that it did not join.
- AC 4. WHEN the pair gave signals that day THEN each signal is one row with: cross time, entry price, stop, 1R in pips, whether the stop was reached and at what time, MFE in R and in pips and its time, and the result in R and in pips (now for today, at the end of the day for a past day), with the same rules and colours as spec 073 (the result never below -1R). An Exit column says how each signal ended: `stop HH:MM` (red), `next HH:MM` when the next signal replaced it (grey, its result is the price at that cross), `23:00` for an open signal of a past day, or `opened` (orange) for the signal still running.
- AC 5. WHEN the pair gave no signal that day THEN the detail says so.
- AC 6. WHEN the chosen day has no candles for that pair THEN the detail says there is no data for that day.
- AC 7. WHEN the day is today THEN the detail updates as new M5 candles close.
- AC 8. WHEN I close the detail THEN it disappears and the list stays as it was.
- AC 9. WHEN on mobile THEN the detail shows the signals as cards.
- AC 10. WHEN the watchlist shows a pair THEN a "Day R" column adds up the R of every signal of the day: a stop counts -1R, a signal replaced by the next one counts its R at that entry, the last one moves with the current price. The "1R" column is named "Risk".
- AC 11. WHEN I pick a target (Off, 1, 1.5, 2, 3, 4 or 5R) next to the broker filter THEN every signal whose MFE reached it counts as +target in the Day R and in the detail Result; the choice is remembered. In the detail, Exit shows `target HH:MM` (green) when the signal reached it, and a Total next to the filters adds up the Day R of the pairs shown.
- AC 12. WHEN I pick a "From" hour (23:00 by default, then 00:00 … 22:00) THEN the tracking still starts at 23:00 but the counter, R, Risk, Pips, MFE, Day R, Total and the detail count only the signals that crossed at or after that hour; a tracked pair with none since then shows 0 signals and no R.

## Out of scope
- A chart in the detail (a later spec).
- Comparing several pairs or days at once.
- Exporting the signals.
