# 077 — Watchlist engine: core

> Status: **closed**
> Epic: [watchlist-autotrader](../../../../epics/watchlist-autotrader/concept.md) (candidate spec 1)

## Context
The watchlist computes every signal of the strategy and its result in R. The trader places those trades by hand. This spec adds the engine that places them in the chosen accounts (DEMO to start) with the same rules, so the account follows what the list counts. The engine is switched on and configured from the frontend; the full status screen (open trades, action log, account R vs list) comes in the next specs, and until then the engine writes its actions to the backend log.

## Affected layers
- backend (the engine, its settings API)
- frontend (the gear icon and Source filter in the journal and live tables; a new Engine section in the main menu, with a Settings tab: the switch and the settings)
- db (engine settings and its open trades, to survive a restart)
- ea only if the design finds a missing command

## User stories
- As a trader, I want to switch the engine on and off and choose its config from the app, so that I control it without touching the server.
- As a trader, I want the engine to trade every watchlist signal of the chosen accounts for me, with the list's entry, stop and exits, so that the account matches the list without my intervention.

## Acceptance criteria
- AC 0. WHEN I open Engine › Settings (its own section of the main menu, `/engine`) THEN I see the on/off switch and its settings: its own From hour and Target (the same choices as the list), the accounts (a multiple choice of the brokers, DEMO by default; each one trades its own signals), the risk (0.5%) and spread saving on/off; changes are saved at once and the engine applies them from the next signal.
- AC 1. WHEN the engine is on AND a new signal of a pair of a chosen account crosses at or after the engine's From hour THEN the engine opens a trade for it.
- AC 2. WHEN spread saving is on AND the price is already at the signal price (ASK ≤ price for a buy, BID ≥ price for a sell) THEN it enters at market; otherwise it places a limit order at the signal price. WHEN spread saving is off THEN it always enters at market.
- AC 3. WHEN a limit is not filled AND the next signal of the pair comes or the price touches the stop THEN the limit is cancelled.
- AC 4. WHEN a trade opens THEN its stop is the signal's stop and its lots risk 0.5% of that account's balance over the stop distance.
- AC 5. WHEN the engine has a Target AND the trade reaches it THEN the trade is closed at T.
- AC 6. WHEN a new signal of the same pair comes THEN the open trade of the pair is closed and the new one opened.
- AC 7. WHEN it is 22:45 Madrid (the broker's session closes and its spread opens) THEN every open trade is closed and every pending limit cancelled; the day change (23:00) does it too if anything is left.
- AC 7b. WHEN a signal crosses between 22:45 and 02:00 Madrid THEN no trade is opened; Engine › Settings shows this rule as a label.
- AC 7c. WHEN the spread at the signal is over twice the pair's average spread of the last 10 minutes THEN no trade is opened (logged).
- AC 8. WHEN the engine is off THEN it opens nothing new; trades already open keep their stop and are still closed by AC 5–7.
- AC 9. WHEN a trade of the engine is closed or modified by hand THEN the engine stops managing it and goes on with the next signal.
- AC 10. WHEN the backend restarts THEN the engine rebuilds its open trades and pending limits from the account (by its magic number) and keeps managing them.
- AC 11. WHEN the EA rejects an order THEN the engine logs it and skips that signal (no retry).
- AC 12. WHEN the engine acts (opens, places, cancels, closes, skips) THEN it writes one line to the backend log with the pair, the signal and the reason.
- AC 13. WHEN a trade, position or order was opened by the engine (its magic number) THEN a blue gear icon shows next to its pair in the journal and in the live Positions and Orders tables, and a Source filter (All / Manual / Engine) shows only one kind.

## Out of scope
- The full status screen: open trades, action log table, account R vs list (specs 2 and 3 of the epic).
- Risk other than 0.5%.
