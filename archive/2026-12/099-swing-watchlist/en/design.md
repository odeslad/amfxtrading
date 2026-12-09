# 099 — Swing strategy and its watchlist · Design

## Approach
A swing pair's history is short: at most about 8 000 H1 candles. So the swing backtest replays **each pair's whole H1 history** in one pure function. It runs again on every H1 close of that pair, and for all pairs on a settings change. A pair's trades are rebuilt, never patched, so the open trade, the closed ones and the "ignore crosses while open" rule always agree.

### db
New table `swing_trades`, one row per trade, open or closed. Its columns:
- `id`, `broker`, `symbol`, `direction`;
- `d1Case` (`strong` | `normal`);
- `entryAt`, `entryPrice`, `stop`, `tp` (R, 0 = Off);
- `exitAt`, `exitPrice`, `exitReason` (`stop` | `tp` | `ema`), all null while the trade is open;
- `r` (null while open), `mfeR`, `periods` (key of the settings it was computed with).

Indexes: `(broker, symbol)` and `(exitAt)`.

The settings reuse `strategy_settings` with the row `swing`:
- `d1Fast/d1Slow` and `h1Fast/h1Slow` are the EMAs;
- `tpWithStrong` / `tpWithNormal` are the strong and normal TPs;
- `spreadRatio/spreadWindow` are the spread filter;
- the M5, counter-trend TP and pause columns stay unused.

The variants reuse `strategy_variants` with `strategy = 'swing'`; their `fromHour` is ignored.

### backend
- **Catalog.** `strategies/catalog.ts` gets a `SWING` type with its legend and `listed: false`; `GET /strategies` skips unlisted types until spec 100. At start, `ensureSwing()` creates its settings row with the swing defaults (H1 20/50, D1 50/200, TPs Off) and a default variant with every cross, if they are missing.
- **Rules, pure.** `swing/swing-rules.ts` holds `replaySwing(h1, d1, settings): SwingTrade[]`.
  - **Entry.** On each H1 candle close, the fast EMA crossing the slow one, with no open trade, opens a trade if the D1 state of the last closed day (`d1StateOf`, spec 095) allows that direction. Bull or strong bull allow buys; bear or strong bear allow sells.
  - **Stop and TP.** The stop is `signalStop` (spec 073) applied to H1, from the previous cross. The TP is the strong TP when the D1 state is strong, otherwise the normal one.
  - **Following candles.**
    1. The stop is checked first (a candle that reaches both counts as a stop, conservative).
    2. Then the TP: at the TP price, R = the TP.
    3. Then the **EMA exit**: the candle closes beyond the slow EMA once the trade has at least 2 higher daily lows (lower highs for a sell). These are counted over the D1 candles closed since the entry day, each against the day before. They need not be consecutive.
  - **MFE.** It follows the best price before the exit.
- **Store.** `swing/swing-store.ts` keeps the swing trades up to date.
  - `rebuildPair(broker, symbol)` loads the H1 history and the D1 candles, replays them and replaces that pair's rows in one transaction.
  - On every tick, the swing module notes the bid. A change of `h1_time` schedules that pair's rebuild 3 s later, as the watchlist does.
  - `recomputeSwing()` rebuilds every pair with H1 candles, tagged with the settings key. It runs when the swing EMAs or TPs change, and at start when no row matches the current key. A newer run wins; a failing pair is logged and keeps its previous rows.
- **Settings route.** `PUT /strategies/:id/settings` branches by strategy. Day trading keeps spec 097's live rebuild and recompute. Swing validates its EMA pairs, saves them and starts `recomputeSwing()` when the EMAs or TPs changed. The day trading watchlist is never touched by a swing change.
- **API.** `/swing` router (authenticated):
  - `GET /swing/trades?from&to` returns the trades closed in the range, every broker, for the Stats.
  - `GET /swing/open` returns the open trades, each with its current R and MFE from the last bid.
  - `GET /strategies/swing` returns its settings and variants through the existing routes; `strategyParam` already accepts any type in the catalog.

### Data flow
Ticks → swing module (bid, H1 close) → `rebuildPair` → `swing_trades` → `/swing/*`. The EA ↔ backend contract does not change.

## Files
- db: `schema.prisma`, migration `swing_trades`.
- backend: `swing/swing-rules.ts` (+ test), `swing/swing-store.ts` (+ test), `swing/swing.ts` (tick hook, open trades), `routes/swing.ts` (+ test), `strategies/catalog.ts`, `strategies/store.ts` (`ensureSwing`), `routes/strategies.ts`, `index.ts`.

## Risks
- **"2 higher daily lows"** (confirmed by the user): days, not necessarily consecutive, whose low is above the day before, from the entry day on.
- **H1 depth differs by broker** (3 to 10 months), so the Stats mix depths. Stats per broker show it.
- **Rebuild load.** A rebuild per pair per hour is about 250 pairs × ≤ 8 000 candles, spread over the minute after the hour.
