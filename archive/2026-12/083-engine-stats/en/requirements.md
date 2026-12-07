# 083 — Engine stats

> Status: **closed**
> Follows [077-watchlist-engine-core](../../077-watchlist-engine-core/en/requirements.md) and [082-engine-account-settings](../../082-engine-account-settings/en/requirements.md); mirrors the watchlist stats of [076](../../076-watchlist-day-r-stats/en/requirements.md).

## Context
The watchlist has stats of what its signals would have made. The engine now trades those signals for real, but nothing shows what it actually made. This spec adds the engine's own stats from its closed trades, and compares them with what the list gave for the same signals.

## Affected layers
- backend · frontend

## User stories
- As a trader, I want to see the R and money the engine made per day and per pair, so that I can judge it.
- As a trader, I want to compare it with the list's R for the same signals, so that I can see what spread and slippage cost.

## Acceptance criteria
- AC 1. WHEN I open Desk › Engine › Stats THEN I see the engine's closed trades of the chosen range (default last 30 days) and account (default all).
- AC 2. The summary shows: total R, trades, win rate, average R per trade, positive and negative days, best and worst day, and money (profit + swap + commission).
- AC 3. "By day" shows the R per day as bars; "By pair" the R per pair, as in the watchlist stats.
- AC 4. Each trade's R = its result in price over the signal's risk (signal price to stop), so a worse fill shows as less R.
- AC 5. A "List" line next to each figure shows the R the list gave for the same signals (with the account's Target), and the gap (engine − list).
- AC 6. WHEN there are no closed engine trades in the range THEN an empty state says so.
- AC 7. On a phone the filters fold into a panel and the charts stack, as in the watchlist stats.

## Out of scope
- Open trades (the live tables and the log show them).
- Saved stats configurations.
