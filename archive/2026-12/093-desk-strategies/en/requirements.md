# 093 — Desk by strategy (frontend)

> Status: **closed**
> Epic: [Strategies](../../../../epics/strategies/concept.md), candidate specs 2 + 3 (merged: the watchlist already filters in the browser, so no backend work is left)

## Context
Spec 092 stored strategies, their settings and variants on the server and moved the engine onto them. The screens still use the old shape: the watchlist keeps From, Target and pairs on the device, and Engine › Settings edits everything per account. Guiding idea: **the watchlist is the backtest of the engine** — both read the same variant and strategy settings.

## Affected layers
- frontend

## User stories
- As a trader, I want to pick a strategy and a variant and see in the watchlist and its Stats exactly what the engine would trade with them.
- As a trader, I want to create and edit variants (name, pairs per broker, From, Target) and the strategy's settings (pause, spread filter) in one place.
- As a trader, I want each engine account to choose its variant, keeping only on/off, risk and spread saving per account.

## Acceptance criteria
- AC 1. WHEN Watchlist or Engine opens THEN a strategy selector (today only Day trading) and its legend (MAs, signal, stop, day end) are shown.
- AC 2. WHEN a variant is picked in Watchlist or its Stats THEN the list and the results use its pairs, From and Target, and skip signals inside the strategy's pause, like the engine; the choice is remembered on the device.
- AC 3. WHEN the variant editor opens THEN I can create, rename, change (pairs per broker, From, Target) and delete variants; deleting one an account trades is refused with the account named.
- AC 4. The strategy settings (pause, spread filter) are edited once for the strategy, with a note that the spread filter only applies to the engine.
- AC 5. WHEN Engine › Settings shows an account THEN it has on/off, variant, risk and spread saving; From, Target, pairs, pause and spread filter are no longer per account.
- AC 6. The device filters of the watchlist (From, Target, pairs) are removed; the broker filter stays as a view filter.
- AC 7. Changes made on another device arrive at once (WS `strategies`).
- AC 8. Mobile works as today (lists, panels, cards).

## Out of scope
- The Swing strategy; changing the engine's or the list's rules.
