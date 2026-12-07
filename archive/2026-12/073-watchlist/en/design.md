# 073 — Watchlist · Design

## Approach
The backend evaluates every pair of every broker with a live pipe on its own, whether or not a screen is open. The day's watchlist is rebuilt from the stored M5 and H1 candles: at startup, and again for each pair at every M5 close. A restart or a missed tick is therefore corrected within one M5 candle, and nothing new is stored. Live ticks only make a pair join at once and keep the distances current. The frontend gets the list over REST when it loads, then over WS about once a second while anything changes (distances move with the price).

## Backend

### `watchlist/` (new module)
- **EMA state per broker × pair**, for H1 (24, 48) and M5 (12, 24).
  - When a pair is first seen, or after an H1 or M5 candle close (the same close detection on the tick stream as the EMA alerts), the module reads the last 300 closed candles of that timeframe from `candles` and keeps the last closed value of each EMA (`calculateEma`).
  - **Live EMA** on each tick: `prev + k · (bid − prev)`, with `k = 2 / (period + 1)`. This is the value the chart shows for the forming candle.
  - A pair without enough candles, or without a bid, is skipped (AC 9).
- **Rules per tick**, using the live values:
  - **H1 trend:** buy when EMA 24 > EMA 48; sell when below.
  - **Entry (AC 1):** the pair is not in today's list, the bid is inside [min(EMA 24, EMA 48), max(…)] and M5 is against the trend. With a buy trend, "against" means M5 EMA 12 < EMA 24 at the last closed M5 candle; with a sell trend, the reverse.
  - **Exit (AC 4):** checked at each H1 close. When the trend of the closed H1 EMAs no longer matches the entry's direction, the entry is removed.
- **Signals (AC 3)**, checked at each M5 close:
  - When the closed M5 EMA 12 crosses EMA 24 in the trend's direction (against at the previous close, in favour now), `signals += 1`.
  - Leaving the zone or crossing the EMA 48 changes nothing (AC 2).
- **Rebuild from candles (the source of truth):**
  - At startup, and for each pair at every M5 close, the module reads the M5 and H1 candles from the start of the day (plus 300 earlier ones for the EMAs) and replays the day M5 candle by M5 candle.
  - For each M5 candle it uses the H1 EMAs of the last closed H1 candle before it. The H1 trend comes from those EMAs.
  - **Entry:** the candle's low–high range overlaps the H1 zone while M5 is against the trend. M5 being against the trend is judged at the previous M5 close.
  - **Signal:** an M5 close where EMA 12 crosses EMA 24 in the trend's direction, once the pair is in and only if an M5 candle has touched the zone since the previous signal (the entry counts as a touch).
  - **Exit:** the H1 trend flips.
  - The result replaces the pair's in-memory entry, so the list always matches the candles.
- **Last signal levels (AC 11):** at each signal the replay keeps the cross candle's close as the price and a stop: the last local valley (buy) or peak (sell) of the M5 EMA 12 between the last cross against the trend and the signal (its deepest point when there is no turn), then the lowest low (highest high) within two candles of it. The row adds `r = (bid − price) / |price − stop|` (mirrored for sells), `null` before any signal.
- **Live (between closes):** a tick inside the zone with M5 against the trend adds the pair at once. The next rebuild confirms it, because that M5 candle's range includes the tick.
- **Day (AC 5):** the day is `tradingDayAt(now)` (spec 068: 23:00 Madrid). The trading day line on the chart marks the same rollover. Entries belong to their day, so a new day starts with an empty list. The day is checked on every evaluation.
- **Snapshot:**
  - `getWatchlist()` returns the rows of today. Each row has: broker, symbol, direction, signals, enteredAt; pips from the bid to the H1 EMA 24 and to the H1 EMA 48 (`(bid − ema) / pip`); M5 gap (`(ema12 − ema24) / pip`, live); and `m5` = `against` | `favour` (live).
  - Pip size comes from `getPipSize`.
- **Broadcast:** a timer every 1 s sends `{ type: 'watchlist', rows }` to every client, only when the rounded rows changed.
- Behind `features.alerts` (the same switch as the other tick evaluators), so a local backend with flags off does not write the table.

### DB
None. The list is rebuilt from `candles` whenever needed.

### HTTP and WS
- `GET /watchlist` (auth) → `{ day, rows }`.
- WS message `watchlist` `{ rows }`, sent to all clients.

## Frontend
- **Route:** `/watchlist` replaces `/schemas`, and `/schemas` redirects to it. The menu entry becomes **Watchlist**, with the same book icon or an eye. The page is `WatchlistPage` with `Tabs`: Watchlist | Schemas. The Schemas tab renders today's `BookPage` unchanged (AC 8).
- **`useWatchlist`:** loads `GET /watchlist` and listens to the `watchlist` WS message. It also reloads on WS resync, as the entry groups do.
- **`WatchlistTable`:** built on `shared/ui` `Table`, which gives cards on mobile. The columns follow the mockup.
  - `Badge` for `against` / `favour`.
  - Sorted with `against` first, then by |M5 gap| ascending.
  - An `EmptyState` when the list is empty.
  - A row click opens `/chart?broker&symbol&timeframe=M5` (AC 10).
  - A header note shows "Day from 23:00 · N pairs · live".

## Data flow
EA ticks (pipe) + `candles` → `watchlist` evaluator (memory, rebuilt from candles) → WS `watchlist` (1 s) / `GET /watchlist` → `useWatchlist` → table.

## Files
- Backend:
  - `src/watchlist/watchlist.ts` (state and rules)
  - `watchlist-rules.ts` (pure, tested)
  - `src/routes/watchlist.ts`
  - `ws/ws.ts` (`broadcastWatchlist`)
  - `index.ts` (wiring)
- Frontend:
  - `features/watchlist/WatchlistPage.tsx`, `WatchlistTable.tsx`, `useWatchlist.ts` (+ CSS)
  - `app/Router.tsx`
  - `app/layout/AppLayout.tsx` (menu)

## Risks
- **Load.** The work per tick is a few multiplications per pair. A rebuild reads one day of M5 candles plus 300 H1 candles for one pair. It runs at every M5 close (all pairs, staggered) and for all pairs at startup: a few hundred light queries every 5 minutes.
- **Missing candles.** The rebuild is only as good as the stored candles. If the EA is down too, that stretch is missing until the candles arrive or are synced.
- **EMA warm-up.** 300 closed candles give EMA 48 on H1 a stable value. A pair with fewer candles is skipped.
- **Broker time vs. day.** The day uses the Madrid clock, as the day P&L does. Candle times stay in broker time and only drive the close detection.

## Mockup
https://claude.ai/artifact/8tH9ztDEQHivFJxLjhPa4v — approved.
- Desktop · Watchlist tab
- Mobile · Watchlist as cards
- Desktop · empty (no pair yet today)
