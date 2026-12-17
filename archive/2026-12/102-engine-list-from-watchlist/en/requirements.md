# 102 — The engine's "list" is the watchlist

> Status: **closed**

## Context
The watchlist is what rules: the engine only does what the watchlist says, with the spread restriction. Engine Stats (spec 083) shows the engine's result next to a "list" figure that should be the watchlist's result. It is not. Today "list" is built trade by trade: for each engine trade, the stored watchlist signal of the same time is looked up and added; a trade whose signal is not found adds nothing. So a day the watchlist closes at +4R can show another "list". On 2026-12-16, after a change of EMA periods recomputed the stored days (spec 097), 141 of the engine's 143 closed trades on the demo account found no signal.

Apart from that, the stored days themselves lose signals: a day is stored from the list as it stands at the close, and a pair whose H1 trend turned during the day is no longer in it, so all its signals of that day are left out. Replayed, 27 of the engine's first 151 trades were on such signals, among them the USDJPY sells of 2026-12-08 at 08:35 and 13:05.

## Affected layers
- backend
- frontend

## User stories
- As the operator, I want the "list" of Engine Stats to be the watchlist's figure for the same days and account, so that the two screens never disagree.
- As the operator, I want a stored day to hold every signal the watchlist gave that day, so that the watchlist's own figure is complete.

## Acceptance criteria

### "List" in Engine Stats
- AC 1. WHEN Engine Stats shows an account and a range of days THEN every "list" figure (total R, win rate, average per trade, positive and negative days, best and worst day, and the day marks of the chart) is the one the Watchlist stats give for that range, that broker and the variant the account trades (its pairs, its From hour, the strategy's pause and TPs).
- AC 2. WHEN the watchlist gives +4R for a day under an account's variant THEN the "list" mark of that day in Engine Stats for that account is +4R, whatever the engine traded.
- AC 3. WHEN "All" accounts is chosen THEN "list" is the sum of the accounts of the engine, each one under its own variant.
- AC 4. WHEN an account has no engine trades in the range but the watchlist gave signals THEN Engine Stats shows the list's figures and the engine's as zero, instead of the empty message.
- AC 5. WHEN the EMA periods change and the stored days are recomputed THEN "list" follows the recomputed watchlist, like the Watchlist stats.
- AC 6. WHEN Engine Stats explains its figures THEN the note says that "list" is the watchlist's result for the account's variant, not the result of the same trades.

### Stored days
- AC 7. WHEN a day is stored and a pair gave signals that day but is not in the list at the close THEN its signals are stored like those of any other pair.
- AC 8. WHEN a pair leaves the list with a signal still open THEN that signal keeps its result under the same rules as a signal of a pair that stays (its stop still counts after the pair has left).
- AC 9. WHEN the list of a past day is opened in the Watchlist THEN it shows the same pairs as today; only the stored signals change.
- AC 10. WHEN the fix is deployed THEN every stored day is recomputed once, without anyone asking for it, and the stats show the progress the way they do after a change of EMA periods.
- AC 11. WHEN the recompute fails or the backend restarts in the middle THEN the stored days stay as they were and the recompute starts again.

## Out of scope
- Keeping the watchlist's history of the EMA periods in use on each day: after a change of periods the whole history, and so "list", is the one of the new periods, although the engine traded the earlier days with the old ones.
- Matching each engine trade with its signal. The gap between the engine and the list is read on the totals.
- Signals the engine traded live that a later replay of the day does not give (found while preparing this spec; see the design).
- The swing strategy.
