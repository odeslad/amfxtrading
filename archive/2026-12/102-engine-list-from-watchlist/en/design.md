# 102 — The engine's "list" is the watchlist · Design

## Approach

### A. "List" comes from the Watchlist stats (AC 1–6) · frontend, then backend clean-up

Engine Stats stops reading a list result per trade. It asks for the same data the Watchlist stats use (`GET /watchlist/stats`, already there) and computes "list" with the same functions (`dayTotals`, `summaryOf` of `watchlist/stats/statsMath.ts`), so the two screens cannot disagree:

- For each account of the engine in view, the signals of its broker are filtered by its variant (pairs, From hour) and valued with the strategy's pause and TPs: the filter the Watchlist stats already build for a desk variant. That piece moves out of `WatchlistStats.tsx` into a shared function so both screens use one copy.
- "All" adds the accounts' day totals (AC 3).
- The list's win rate and average per trade are over the list's signals, not over the engine's trades.
- The empty message shows only when there are neither engine trades nor list signals (AC 4).
- The note under the chart is reworded (AC 6).

The screen keeps its layout: same tiles, same chart with the list mark. Only the origin of the "list" numbers and the note's text change.

Backend, once the frontend no longer reads them: `engine-stats.ts` stops looking up `watchlist_day_signals` and drops `listR`, `listMfeR` and `listD1State` from each trade.

### B. Stored days keep every signal (AC 7–11) · backend

- `replayDay` follows the last signal until the day ends even after the pair has left the list: today its stop and best price stop being tracked when the H1 trend turns. The signal is valued like any other: −1R if its stop was reached, otherwise at the next signal's price or at the day's close.
- The store stops going through the list's rows. A new `getSignalsOfDay(day, periods)` in `watchlist.ts` replays every pair and returns its signals whether or not the pair is in the list at the close. `getWatchlistOfDay` (what the Watchlist shows for a past day) keeps returning only the pairs in the list (AC 9).
- One recompute on deploy: the key stored with each day (`watchlist_days.periods`) gains a rules version (`…·20/50 #2`). Every stored day has the old key, so the start check that exists (`needsRecompute`) runs the recompute that exists (spec 097): progress by WebSocket, all days replaced in one transaction, nothing touched on failure, started again on the next boot if interrupted.

No database change, no new dependency, no change in the contract with the EA.

## Mockup

No screen gains or loses a piece: Engine Stats keeps its tiles and chart, and only the note's text changes. Proposed: no mockup for this spec. If one is wanted, it is the current Engine Stats screen with the new note.

## Files

| File | Change |
|---|---|
| `backend/src/watchlist/watchlist-rules.ts` | `replayDay` keeps following the last signal without an entry |
| `backend/src/watchlist/watchlist.ts` | `getSignalsOfDay` |
| `backend/src/watchlist/watchlist-store.ts` | Stores from `getSignalsOfDay`; versioned key |
| `backend/src/engine/engine-stats.ts` | Drops the per-trade list result (last) |
| `frontend/src/features/watchlist/stats/` | The desk filter as a shared function |
| `frontend/src/features/engine/stats/` | `useEngineStats`, `engineStatsMath`, `EngineStats`, tiles: list from the watchlist stats |
| Tests | `watchlist-rules`, `watchlist-store`, `engine-stats`, `engineStatsMath`, `statsMath` |
| `backend/docs/architecture.md`, `.claude/CLAUDE.md` | Stored days and what "list" is |

## Order

1. Backend B and its recompute, deployed alone.
2. Frontend A, deployed when the user asks.
3. Backend clean-up of `engine-stats.ts`, deployed last.

## Risks

- **Watchlist stats will move** after the recompute: more signals, most of them losers. Expected; it is the fault being fixed.
- **The recompute takes minutes** and loads the database while it runs, as on any change of periods. Deploy outside the session's busy hours.
- **`replayDay` is shared with the live watchlist.** A pair that left the list is not shown, so nothing visible changes and the engine hears the same signals; the tests of the rules guard it.
- **"List" and the engine no longer cover the same trades.** A day the engine was off, or a signal it skipped for the spread, counts in "list" and not in the engine. That is the gap the screen is meant to show.

## Found while preparing this spec, not addressed

Replaying each of the engine's 152 trades (demo, 2026-12-07 to 12-16) on its day with the periods of the time, 26 are not in the replay: 8 were heard under the rule in force before spec 096 (checked: a replay with the old rule gives them, among them the 18:05 USDJPY sell of 2026-12-08), 1 is after the change of periods, and 17 are one M5 candle away from the replayed signal or absent. For those 17 the likely cause, not proven, is that the engine hears a signal on the candle built from ticks (spec 025) and the EA's candle replaces it a minute later; in 9 of them the price the engine recorded is not the close stored today. With "list" equal to the watchlist this does not break the comparison, but it means the engine can hold a few trades the stored watchlist does not have. Left for a later spec if the user wants to settle it.
