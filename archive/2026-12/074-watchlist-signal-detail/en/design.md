# 074 — Watchlist signal detail · Design

> Requirements: [requirements.md](requirements.md)

## Approach
The detail reuses the watchlist's replay of the day (spec 073): same candles, same rules, nothing stored. `replayDay` learns to keep every signal of the day, not only the last one, and a new endpoint replays one pair on one chosen day. The frontend opens a panel under the list that asks that endpoint and asks again when today's pair closes an M5 candle.

## Backend
### `watchlist/watchlist-rules.ts` (pure)
- New `SignalRecord { crossAt, price, stop, stoppedAt, best, bestAt }` (times = candle open time on the candles' clock; `stoppedAt` null while open).
- `replayDay` keeps a `signals: SignalRecord[]` list: a new signal is pushed with `bestAt = crossAt`; each later candle advances the **last** open record (`advanceSignal`), setting `bestAt` when `best` moves and `stoppedAt` the first time the stop is reached. A new signal leaves the previous one where it was (it stops moving), as the list already does with `lastSignal`.
- `DayReplay` gains `signals` and `lastCandle { close, m5Against }` (for the result). The live watchlist keeps using `entry.lastSignal`: no change to its behaviour.
- A `dayEnd` (optional) parameter stops the replay at the end of a past day.

### `watchlist/watchlist.ts`
`getSignalDetail(broker, symbol, day)`:
- `dayStart` = `day` 00:00 on the candles' clock (broker midnight = 23:00 Madrid, as `d1_time`), `dayEnd` = +24 h.
- Loads M5 and H1 from `dayStart − 300` bars to `dayEnd` (same `loadCandles`, with an upper bound) and calls `replayDay`.
- Returns `{ hasData, joined: { at, direction } | null, signals: SignalDetail[] }`, where `hasData` = some M5 candle inside the day, and each `SignalDetail` = record + `riskPips`, `mfeR`, `mfePips`, `r`, `resultPips`, `open` (last signal not stopped). The result price is the bid for today (from the live state if the pair has one) or the last close of the day; R follows `signalR` (never below −1, `null` once stopped with M5 against again), pips with the same `pipOf` as the list.

### `routes/watchlist.ts`
`GET /watchlist/detail?broker=&symbol=&day=YYYY-MM-DD` → 200 with the object above; 400 for a missing or malformed parameter. Behind `requireAuth` like the list. Times go out as ISO strings.

## Frontend
- `features/watchlist/useSignalDetail.ts`: loads `GET /watchlist/detail` for `{broker, symbol, day}`; when `day` is today, reloads on the WS `candle` message of that broker, symbol and `M5` (already sent to everyone) and on `subscribeResync`.
- `WatchlistTable`: an `IconButton` (≡) before the symbol (in the card too); active in orange for the pair shown; it calls `onDetail(broker, symbol)`.
- `SignalDetail.tsx` + `.module.css` under the list (`Section` with top accent):
  - title, `IsoDateInput` (default today), broker `Select` (visible brokers), pair `Select` (the broker's active pairs, same source as the chart), close `IconButton`;
  - header line: "Joined at HH:MM · SIDE · N signals · updates at every M5 close" (the last part only for today) or "Did not join the watchlist";
  - `Table` with #, Cross, Side (BUY green · SELL red: the H1 trend may flip and the pair join again the other way the same day), Entry, Stop, 1R, Exit (`stop HH:MM` red, `next HH:MM` grey, `23:00` grey on a past day, `opened` orange), MFE (R, list colours), MFE p, MFE at, Result (R · pips); `renderCard` for mobile as in the mockup;
  - `EmptyState` for "No signal that day" and "No data for that day"; `Loading` while loading.
- Times shown like the list (candle clock − 1 h = Madrid). The panel state lives in `WatchlistPage` (not persisted); the row button only fills the selectors.

## Data flow
candles (DB) → `GET /watchlist/detail` → panel. Today: WS `candle` (M5, that pair) → reload.

## Files
- backend: `src/watchlist/watchlist-rules.ts`, `watchlist-rules.test.ts`, `watchlist.ts`, `watchlist.test.ts`, `src/routes/watchlist.ts`
- frontend: `src/features/watchlist/{useSignalDetail.ts, SignalDetail.tsx, SignalDetail.module.css, WatchlistTable.tsx, WatchlistTable.module.css, WatchlistPage.tsx}`
- No DB change, no new dependency, no EA contract change.

## Risks
- A past day loads ~600 M5 + ~324 H1 candles per request: cheap; no cache.
- Today's result uses the live bid only if the pair is in the live state; otherwise the last closed candle (a few minutes behind).

## Mockup
Approved: https://claude.ai/artifact/CNvhko2n13goPNS5z4Cusd
- Desktop · list + signal detail
- Mobile · detail as cards
- Desktop · no signal / no data
