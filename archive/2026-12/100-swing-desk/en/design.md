# 100 — Swing in the desk · Design

## Approach
Swing reuses the desk's pieces: the strategy selector, the rules legend, the variant picker, the settings and variants panels, and the Stats tiles and charts. What is new: two tables of trades instead of a day's list, a small H1 chart for a trade, and a live push of the open trades. The server keeps its load low: the live R comes from the bid it already holds, and nothing reloads on a timer.

## backend
- **Catalog.** Swing becomes `listed: true`. `GET /strategies` builds each legend from that strategy's own settings (`periodsOf(settings)`), not from the day trading periods.
- **Live open trades.** `swing/swing.ts` keeps the open trades in memory, loaded from `swing_trades` at start and after each pair rebuild or recompute. Every second, it works out each open trade's R and MFE at the last bid (`withLive`, spec 099). It sends a `swing_open` message with the open trades only when something changed; the R is rounded to 0.01. The open trades are a few dozen rows, so no database read happens per tick.
- **Only to who looks.** The `subscribe` frame (spec 041) gains an optional `swing: boolean`; a frame without it means false, since each frame replaces the last. `swing_open` goes only to clients with `swing: true`.
- **Changes.** After a pair rebuild that changes its closed trades, and when a recompute ends, the server sends `swing_trades_updated`, a small message to every client. The open table and the Stats reload once on it. A `strategies` message tells the settings panel how far the recompute is (`recompute` on the Swing strategy, like spec 097).
- **Trade chart.** The chart reads `GET /candles` (H1, from 100 candles before the entry to 50 after the exit, about 300 at most) only when the panel opens.

## frontend
- **`WatchlistPage`.** It branches on the strategy: day trading renders as today; Swing renders `SwingWatchlist`. The page keeps the tab bar, the strategy bar, the variant picker and the broker filter. For Swing there is no day picker, and the totals of both tables sit in the tab bar.
- **`features/swing/`:**
  - `useSwingTrades`: loads `/swing/open` and `/swing/trades` (last 3 months; 7 days until 2026-12-13), subscribes with `swing: true` while mounted, applies `swing_open` and reloads on `swing_trades_updated`.
  - `SwingTables`: the Open and Closed tables (`Table` from `shared/ui`, cards on mobile).
  - `SwingTradePanel`: the trade detail. It opens on the side on desktop and as a bottom sheet on mobile, like New Trade.
  - `SwingTradeChart`: a small read-only `lightweight-charts` chart with the H1 candles, the two H1 EMAs (`calculateMa`), entry, stop and TP price lines, and entry and exit markers.
- **Stats.** `WatchlistStats` with Swing reads `/swing/trades` over the range and reuses `StatsSummary`, `DayRChart` and `PairRChart`. Trades count on their exit day. The extra **Exits** tile shows the share closed by stop, EMA and TP.
- **Settings panel.** For Swing it shows the D1 and H1 EMAs, the strong and normal TPs and the spread filter. It hides the pause, the M5 EMAs and the counter-trend TPs, and shows the recompute progress.
- **Variants panel.** For Swing it hides From.
- Every control comes from `shared/ui`. Nothing changes for day trading.

## Data flow
Ticks → `swing.ts` (bid) → `swing_open` (WS, subscribers only) → Open table.
H1 close → `rebuildPair` → `swing_trades_updated` → `/swing/open` + `/swing/trades` reload.
Settings → recompute → `strategies` (progress) → `swing_trades_updated` at the end.

## Files
- backend: `strategies/catalog.ts`, `routes/strategies.ts`, `swing/swing.ts` (+ test), `swing/swing-store.ts`, `ws/policy.ts` (+ test), `ws/ws.ts`, `index.ts`.
- frontend: `features/watchlist/WatchlistPage.tsx`, `features/watchlist/stats/WatchlistStats.tsx`, `features/swing/*` (new), `features/strategies/StrategySettingsPanel.tsx`, `features/strategies/VariantsPanel.tsx`, `features/strategies/StrategyBar.tsx`, `lib/useStrategies.ts`, the WS client (subscribe frame).

## Contract
The EA ↔ backend contract does not change. The WS `subscribe` frame gains an optional field, so older clients keep working.

## Risks
- **The subscribe frame replaces the tick set and the swing flag together.** The chart page and the watchlist both send frames. The client must merge its tick pairs and the swing flag into one frame, or one page's frame would drop the other's.
- **The chart reads candles in broker time** (memory: candle time convention). It uses the same 1 h shift as the chart page.

## Mockup
Approved on 2026-12-10: https://claude.ai/artifact/61Kuuk1tNXsQgQUKZMe89y
- Desktop · Swing watchlist + H1 detail
- Desktop · Swing Stats
- Desktop · Swing settings and variants
- Mobile · Swing watchlist
- Mobile · Trade detail
