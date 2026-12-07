# 079 — Engine log

> Status: **closed**
> Follows [077-watchlist-engine-core](../../077-watchlist-engine-core/en/requirements.md); epic [watchlist-autotrader](../../../../epics/watchlist-autotrader/concept.md), candidate spec 2.

## Context
The engine (spec 077) writes one `[ENGINE]` line per action to the backend log: opened, limit placed, filled, cancelled, closed, skipped (spread, hours, no price), rejected, let go after a manual change. Those lines live only in the server's log file, so the trader cannot see from the app what the engine did. This spec keeps each action and shows it under the engine's settings, live.

## Affected layers
- db · backend · frontend

## User stories
- As a trader, I want to see under the engine's settings what it did and why, so that I can follow it without asking for the server's log.
- As a trader, I want new actions to appear at once, so that I can watch it work.

## Acceptance criteria
- AC 1. WHEN the engine acts (open, place, fill, cancel, close, done, skip, reject, settings change) THEN the action is stored with its time, account, pair, signal time, action, detail (lots, price, ticket, reason).
- AC 2. WHEN I open Desk › Engine THEN, under the settings, I see the latest actions, newest first: time (Madrid), account, pair (green for buy, red for sell when known), action and detail.
- AC 3. WHEN the engine acts while the screen is open THEN the new line appears at the top without reloading.
- AC 4. WHEN there are more actions than shown THEN I can load older ones.
- AC 5. WHEN there are no actions yet THEN an empty state says so.
- AC 6. WHEN an action is older than 30 days THEN it is deleted.
- AC 7. WHEN I filter by account THEN only that account's actions show.

## Out of scope
- The engine's open trades with their R, and its result against the list (later spec).
- Changing what the engine does.
