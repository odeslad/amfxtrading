# 087 — Watchlist pairs filter

> Status: **closed**
> Follows: [086 — Engine pairs per account](../../../../archive/2026-12/086-engine-pairs-per-account/en/requirements.md)

## Context
The engine can now skip the pairs turned off in an account (spec 086). The watchlist still lists every active pair of every broker, and its Total R counts them all, so the user can't see the day as the engine would trade it. The watchlist filters (Day, From, Target, Broker) live on the device.

## Affected layers
- frontend

## User stories
- As a trader, I want to turn pairs off in the watchlist, per broker, so that the list and its Total R show only the pairs I care about.

## Acceptance criteria
- AC 1. WHEN the user opens the watchlist THEN a **Pairs** filter sits in the filter bar next to Broker and reads how many pairs are on (e.g. "12/28"); with every pair on it reads "All".
- AC 2. WHEN the user opens the filter THEN a panel shows, for each broker in the list (only the chosen one when Broker isn't All), its active pairs as chips with All / None, as in Engine › Settings.
- AC 3. WHEN a pair is turned off THEN its row leaves the list and stops counting in Total R at once.
- AC 4. WHEN the page is reloaded THEN the choice is kept on that device, per broker.
- AC 5. WHEN every pair of the shown brokers is off THEN the list shows its empty state.
- AC 6. On mobile the panel opens full width and the chips wrap.
- AC 7. WHEN the user opens Watchlist › Stats THEN the same Pairs filter sits next to Broker, shares the same choice, and the pairs turned off leave the charts and the summary.

## Out of scope
- Linking to the engine's pairs (spec 086); saving the choice on the server; the signal detail.
