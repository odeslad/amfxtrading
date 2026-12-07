# 084 — Remove the watchlist stats configs

> Status: **closed**
> Undoes the saved configurations of [076-watchlist-day-r-stats](../../../../specs/076-watchlist-day-r-stats/en/requirements.md).

## Context
Watchlist › Stats lets the trader save named filter sets (broker, From, Target, range). The trader will not use them and wants them gone, screen to database.

## Affected layers
- frontend · backend · db

## Acceptance criteria
- AC 1. WHEN I open Watchlist › Stats THEN there is no Config list nor Save as button; the filters (range, broker, From, Target) and the charts work as before.
- AC 2. `GET`/`PUT /watchlist/stats-configs` no longer exist.
- AC 3. The `watchlist_stats_configs` table is dropped, with its saved rows.

## Out of scope
- Any other change to the watchlist stats.
