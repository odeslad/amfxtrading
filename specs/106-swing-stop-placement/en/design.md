# 106 — Swing stop placement and MAE · Design

## Approach
One new strategy setting, `stopPlacement` (`candle` | `ema`), stored with the other strategy settings and read only by Swing. The swing rules take it and place the stop either with today's rule or on the fast H1 EMA's value at the same valley. A change follows the path the EMAs and TPs already use: save, recompute every pair, announce progress, reload.

Each swing trade also gains its MAE, tracked candle by candle with the function day trading already uses (`trackAdverse`): a new best freezes the worst price seen before it.

## Per layer

### db
- `strategy_settings."stopPlacement" TEXT NOT NULL DEFAULT 'candle'` (`StrategySettings.stopPlacement`). Hand-written migration `20261213120000_swing_stop_placement`; existing rows take the default.
- `swing_trades."maeR" DOUBLE PRECISION NOT NULL DEFAULT 0` (`SwingTrade.maeR`), in the same migration; filled by the recompute the deploy starts.

### backend
- `strategies/account-settings.ts` · `strategies/store.ts`: `StrategySettingsValue` gains `stopPlacement`; defaults `candle` for both strategies.
- `routes/strategies.ts`: `PUT` settings validates `stopPlacement` (`candle` or `ema`, else 400; missing = keep the stored one, so an older frontend keeps working). `stopPlacement` joins `SWING_REPLAY_KEYS`: changing it starts the swing recompute. For day trading the value is stored and never read.
- `watchlist/watchlist-rules.ts`: the valley search of `signalStop` moves to its own function (`stopValley`, the index of the fast EMA's last valley or peak, with today's fallback). `signalStop` keeps its result to the cent; day trading is untouched.
- `swing/swing-rules.ts`: `SwingSettings` gains `stop`. With `candle` it calls `signalStop` as today; with `ema` the stop is the fast EMA's value at `stopValley`. The existing check that skips a signal whose stop is not beyond the close stays. Each candle of an open trade goes through `trackAdverse`; `maeR` is that adverse price in R, zero or negative, two decimals.
- `swing/swing.ts`: `withLive` passes `maeR` as stored. It moves on each H1 close, not on each tick: a tick that makes a new best would need the worst price since the last candle, which is not kept.
- `swing/swing-store.ts`: `getSwingSettings` reads it; `swingKey` gains the placement (`…·candle`), so the rows stored today no longer match and the first start after the deploy recomputes every pair once, which fills the MAE.
- `strategies/catalog.ts`: the Swing legend's stop line names the placement in use.
- Tests: `swing-rules.test.ts` (EMA stop at the valley, fallback with no turn, skipped signal, `candle` unchanged, MAE before the MFE), `watchlist-rules.test.ts` (same stops as before the refactor), `routes/strategies.test.ts` (validation, recompute on change).

### frontend
- `lib/useStrategies.ts`: `StrategySettings.stopPlacement`.
- `features/strategies/StrategySettingsPanel.tsx`: with Swing, a **Stop** section between the EMA periods and the take profit: a `Row` "Placement" with a `Segmented` (Candle | EMA) and a `Hint` describing the chosen option. A change goes through the panel's confirm dialog with the swing recompute text, like the EMAs and TPs. Day trading does not render the section.
- `features/swing`: `SwingTrade.maeR`; an **MAE** column last in both tables, a field in the mobile cards and a row in the detail panel after the MFE (`maeText` in `swingFormat.ts`).
- The legend comes from the backend: no frontend change.

## Data flow
Settings panel → `PUT /strategies/swing/settings` → saved → swing recompute (`strategies` WS message with progress, as today) → `swing_trades_updated` → the watchlist and Stats reload. No change in the EA or its contract.

## Mockup
https://claude.ai/artifact/Sz4edkrTehsrS8rnUhUh9o — approved 2026-12-13.
- Desktop · Stop on Candle (default)
- Desktop · Stop on EMA, recomputing
- Desktop · confirm
- Mobile · settings
- Mobile · confirm
- Desktop · tables and detail with MAE
- Mobile · cards with MAE

## Alternatives
- **Per variant** instead of per strategy: both placements side by side in Stats, but swing trades are stored once per pair, not per variant. Discarded with the user (out of scope).
- **A `Select`** instead of the `Segmented`: same as the TP rows, but two options read better side by side and leave room for the explanation below.

## Risks
- The EMA stop is closer to the entry: more trades stopped and a larger R per pip. Expected; that is what the setting is for.
- A wrong refactor of `signalStop` would move the day trading stops: covered by a test that compares the stops before and after on the same candles.
- The deploy recomputes every swing trade once (about a minute); until it ends the MAE shows 0.
- The recompute takes about a minute and the tables show the previous placement until it ends, as with an EMA change.
