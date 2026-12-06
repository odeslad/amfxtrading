# 076 — Watchlist: Day R stats · Design

## Approach
Store, once per closed day, every signal outcome the past-day list already computes (`getWatchlistOfDay` → `WatchlistRow.daySignals`). The stats endpoint returns those stored signals for a date range and broker; the frontend applies From and Target with the helpers the list already uses (`crossedFrom`, `withTarget` in `watchlistFormat.ts`) and adds them up per day or per pair. One rule set, one place: the stats can never disagree with the list.

### Alternatives considered
- **Compute on request** (replay each day of the range): no new table, but ~6 s per day → minutes for 30 days. Rejected.
- **Store the Day R already aggregated per config**: fast, but every new From/Target value would need a new fill. Rejected: storing per signal keeps any filter instant.

## db
Migration `NNN_watchlist_stats` (hand-written SQL):

- `watchlist_days` — `day` (timestamp, PK: broker midnight on the candles' clock), `stored_at`. A row means "this day is stored", even when it had no signals; a day without a row has no data (weekend, no candles) → no bar (AC 9).
- `watchlist_day_signals` — `id`, `day` (FK → `watchlist_days`, cascade), `broker`, `symbol`, `cross_at`, `r`, `mfe_r` (nullable), `risk_pips`. Index `(day, broker)`.
- `watchlist_stats_configs` — `id`, `user_id` (FK), `name`, `position`, `broker` (nullable = all), `from_hour` (default 23 = whole day), `target` (default 0 = Off), `range_days` (default 30), `updated_at`. Same pattern as `split_layouts` (spec 063).

## backend
- `watchlist/watchlist-store.ts` (new):
  - `storeDay(day)`: `getWatchlistOfDay(day)` → in one transaction delete and insert the day's `watchlist_days` row and its signals.
  - `fillMissingDays()`: the distinct days with M5 candles (excluding the live day) that have no `watchlist_days` row, oldest first, stored one by one. Runs on start (this is the one-time fill of AC 8, and it also heals a day missed while the backend was down) and after each day close.
  - Day close: `fillMissingDays()` runs every 5 minutes; a day counts as closed once a later day has M5 candles: its last candle is saved by the first tick after the rollover (spec 025), so a Friday is stored when the market opens again (Sunday 23:00 Madrid). After the first fill it only scans the days after the last stored one.
- `GET /watchlist/stats?from=&to=&broker=` → `{ days: string[], signals: { day, broker, symbol, crossAt, r, mfeR, riskPips }[] }`; `days` lists the stored days in the range so the frontend tells "0R" from "no data". Validated with `parseDay` (400).
- `GET /watchlist/stats-configs`, `PUT /watchlist/stats-configs` (replaces the user's list, like `/split-layouts`).
- Behind `FEATURE_WATCHER`? No: it only reads candles and writes its own tables. The fill is skipped when `FEATURE_WS_BROADCAST === 'false'`, so a local backend does not write to the production DB.

## frontend
- `WatchlistPage`: third tab `Stats` (`Watchlist | Stats | Schemas`).
- `features/watchlist/stats/`:
  - `useWatchlistStats(range, broker)` — fetch.
  - `useStatsConfigs()` — list, save as, rename, delete (auto-save with `PUT`).
  - `statsMath.ts` — pure: filter by From (`crossedFrom`), apply Target (`withTarget`), sum per day / per pair, summary (total, avg/day, positive, negative, best, worst). Unit tests.
  - `DayRChart.tsx` — vertical bars per day; `PairRChart.tsx` — horizontal bars per pair. Plain divs with CSS Modules (no chart library, no new dependency), as in the mockup.
  - `StatsSummary.tsx` with `StatTile`/`StatStrip`; filters with `Select`, `IsoDateInput`, `Segmented`, `Button` from `shared/ui`.
- Mobile: filters in a `SidePanel` bottom sheet, summary under the chart (AC 10).

## Data flow
candles → (day close / start) `storeDay` → `watchlist_day_signals` → `GET /watchlist/stats` → `statsMath` (From, Target, sums) → charts + summary.

## Risks
- The fill on first deploy replays every past day with candles (~6 s each, 4 workers): a few minutes of DB load in the background. It runs one day at a time and logs progress.
- If the rules of the list change later, stored days keep the old outcomes; a rule change must clear `watchlist_days` so the fill recomputes them (noted in the code).
- No EA ↔ backend contract change.

## Mockup
https://claude.ai/artifact/5L9namdSrMckERRbNJP2nc — approved 2026-12-05.
- Desktop · Stats tab, By day (config select with Save as / Rename / Delete, range, broker, From, Target, By day / By pair, summary, day bars with hover).
- Desktop · Stats tab, By pair (horizontal bars, best to worst).
- Mobile · chart full width, summary below, filters in a bottom sheet.
