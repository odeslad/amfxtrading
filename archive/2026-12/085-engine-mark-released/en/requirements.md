# 085 — Engine mark: managed or released

> Status: **closed**
> Follows: [077 — Engine](../../../../specs/077-watchlist-engine-core/en/requirements.md)

## Context
The gear next to a position or order says it carries the engine's magic number. When the trader changes its SL or TP by hand, the engine lets it go ("Changed by hand, left alone") and stops closing it at the next signal or at 22:45, but the gear looks the same, so the trader cannot tell whether the engine still manages it.

## Affected layers
- backend · frontend

## User stories
- As a trader, I want to see at a glance whether the engine still manages a position or order, so that I know which ones are left to me.

## Acceptance criteria
- AC 1. WHEN an open position or pending order has the engine's magic and the engine manages it THEN its gear shows in blue with the hover text "Managed by the engine".
- AC 2. WHEN the engine has let it go (changed by hand, or any entry the engine no longer tracks) THEN its gear shows in grey with the hover text "Opened by the engine · left to you".
- AC 3. WHEN the trader changes the SL or TP of a managed position THEN its gear turns grey within a couple of seconds, without reloading.
- AC 4. The same applies in Journal › Positions and Orders, on desktop tables and mobile cards.
- AC 5. Closed trades keep the blue gear as today.

## Out of scope
- Changing what the engine does with a position changed by hand.
- Detecting a pending order moved only in price (the engine does not detect it today).
