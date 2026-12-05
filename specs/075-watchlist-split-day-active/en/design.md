# 075 — Watchlist: split view, list day and active entry · Design

> Requirements: [requirements.md](requirements.md)

## Approach
Same rules and replay as 073/074, nothing stored. A past day's list is the replay of every pair that has M5 candles that day, read once over REST. The active-entry mark is a flag on today's live rows. The split view is page layout only.

## Backend
### `watchlist/watchlist.ts`
- `active: boolean` on `WatchlistRow`: the last signal's cross candle is the M5 candle that just closed, i.e. `state.m5Time === lastSignal.crossAt + 5 min` (the candle now forming is the one after the cross). The cross time comes from the last `daySignals` record. False on a past day.
- `getWatchlistOfDay(day)`: the distinct `(broker, symbol)` with M5 candles in `[day, day + 24 h)`, each replayed with `replayDay(m5, h1, day, dayEnd)` (the 074 loader); a row for each pair with an entry at the end of the day, built with the day's last close as the price and the closed EMAs as they are (no live EMA step). Same fields as today's rows (`dayR`, `daySignals`, …), `active: false`.
- The replays run four pairs at a time (6.4 s for 49 pairs through the tunnel, 26 s one by one).

### `routes/watchlist.ts`
`GET /watchlist?day=YYYY-MM-DD`: today or no `day` → the live rows as now; a past day → `getWatchlistOfDay`; a malformed day → 400 (same parser as `/detail`).

## Frontend
- `useWatchlist(day)`: today → REST + WS `watchlist` as now; a past day → one REST call, no WS.
- `WatchlistPage`:
  - a `Day` `IsoDateInput` first in the filters (default today, not persisted: the page opens on today); the note says `Day dd/mm from HH:00 · N pairs · live` or `· at 23:00 close`.
  - opening the detail from a row sets its day to the list's day; the detail keeps its own selector.
  - desktop (`min-width: 769px`) with a detail open: the page becomes a column of fixed height (viewport minus the header), list `flex: 2`, detail `flex: 1`, each `overflow-y: auto` with sticky table heads; no detail: the list as today. Mobile: one scroll as today.
- `WatchlistTable`: an orange blinking `StatusDot` (`pending`, the design system's 0.7 s pulse) after the symbol when `row.active`, with `aria-label="Entry active"`; in the card too.

## Data flow
Today: ticks → live state → WS `watchlist` (with `active`). Past day: candles → `GET /watchlist?day` → list. Detail: unchanged (074).

## Files
- backend: `src/watchlist/watchlist.ts`, `watchlist.test.ts`, `src/routes/watchlist.ts`, `watchlist.test.ts`
- frontend: `src/features/watchlist/{useWatchlist.ts, WatchlistPage.tsx, WatchlistPage.module.css, WatchlistTable.tsx, WatchlistTable.module.css, SignalDetailPanel.module.css}`
- No DB change, no new dependency, no EA contract change.

## Risks
- A past day replays every pair (~30 per broker × brokers): about a second per broker sequentially; acceptable for a one-off view, shown with `Loading`.
- The split needs the page to know the viewport height under the app header; checked against `AppLayout`.

## Mockup
Approved: https://claude.ai/artifact/8VvDbHFznjYgZFvqJiB7vp
- Desktop · split view (list 2/3 · detail 1/3), day selector, active entry
- Desktop · list of a past day (no live, no active mark)
- Mobile · one scroll, as today
