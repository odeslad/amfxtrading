# 095 — D1 state and a TP per case · Design

## Approach

The D1 state is a property of a **pair on a day**: it is read once per pair when its day is replayed (last closed D1 candle, D1 EMA 50 / 200) and stamped on every signal of that day. The **case** (with/counter × normal/strong) follows from the signal's direction and that state. The four TPs live in the strategy settings; whoever computes a result (watchlist in the browser, engine on the server) looks up the TP of the signal's case instead of the variant's Target.

## Data flow

```
D1 candles ─► d1StateOf(pair, day) ─► replay stamps signal.d1State ─► WS / GET watchlist rows (row.d1State, daySignals[].direction + d1State)
                                                     │                     └─► browser: withTarget(r, mfeR, tpOf(settings, case))
                                                     ├─► watchlist_day_signals.direction + d1State ─► GET stats ─► Stats
                                                     └─► engine: targetPrice(..., tpOf(settings, case)); entry logs the case
GET /strategies settings: { pauseFrom, pauseTo, spreadRatio, spreadWindow, tpWithStrong, tpWithNormal, tpCounterNormal, tpCounterStrong, d1Fast: 50, d1Slow: 200 }
```

## Per layer

**db** (one migration)
- `strategy_settings`: `tpWithStrong`, `tpWithNormal`, `tpCounterNormal`, `tpCounterStrong` (`Float`, default 0 = Off).
- `strategy_variants`: drop `target`.
- `watchlist_day_signals`: `direction` (`buy`/`sell`) and `d1State` (`strong_bull`, `bull`, `bear`, `strong_bear`, null = unknown), both nullable.
- `engine_entries`: `tpCase` (nullable text).

**backend**
- `watchlist/d1-state.ts`: `d1StateOf(d1Candles, dayStart)` — close of the last D1 candle before `dayStart` against the EMA 50 / 200 of the closes up to it (warm-up 400 candles; fewer than 200 → null); `caseOf(direction, state)`; `tpOf(settings, case)` (null state → with, normal). Fixed `D1_FAST = 50`, `D1_SLOW = 200` (configurable in 096). Unit tests on each.
- `watchlist.ts`: the day replay loads the D1 candles once per pair and day and stamps `d1State`; rows expose `d1State` and `daySignals[].direction` / `d1State`; the signal detail gets each signal's case.
- `watchlist-store.ts` / `routes/watchlist-stats.ts`: store and return `direction` and `d1State`.
- **Backfill** of the stored days (AC 6), once at start while any stored signal lacks `direction`: direction = the H1 EMA 24 / 48 trend at the signal's cross (signals always go with it); `d1State` from the D1 candles of its day. Signals whose candles are missing stay null (they take the *with, normal* TP).
- Strategy settings: parse and store the four TPs (options = `STATS_TARGETS`); the variant body loses `target` (a body with `target` is still accepted and ignored, so the page open during the deploy keeps saving).
- `engine.ts`: TP = `tpOf(strategy settings, caseOf(signal))`; the entry and its "open" event carry the case. Account settings composition loses `target`.
- `engine-stats.ts`: each trade returns its list signal's `direction` / `d1State` so the browser applies the same TP.

**frontend**
- `features/strategies/tpCase.ts`: `caseOf`, `tpOf`, labels (`Strong bull`, …, case names) — mirrored from the backend, with tests.
- Watchlist (`rowFrom`), Stats (`statsMath.counted`), `SignalDetailPanel`, Engine Stats (`listROf`): the TP of each signal's case instead of the variant's Target.
- Watchlist row: a **D1** column (desktop) and a chip in the card (mobile) with the state, toned green / red, stronger tone for strong.
- `StrategySettingsPanel` (new, `SidePanel`): opened by a gear `IconButton` next to the strategy select; Session (pause, spread filter), Take profit (four selects, each named by its case with an example: "With, strong — buy in strong bullish"), Daily trend (EMA 50 / 200, read-only, "editable in a later spec"). Each change opens a `ConfirmDialog` ("Applies to every engine account and to the backtest") before saving.
- `VariantsPanel`: the strategy settings section and the Target select go; `variantText` = "name · From HH".
- `useStrategies`: settings type with the four TPs; `Variant` without `target`.

## Contract and deploy

Backend first (db migration + backend in one push): the open page still sends `target` on variants (ignored) and reads results with its variant Target until the frontend deploys minutes later. No EA change.

## Risks
- D1 history: a pair with fewer than 200 D1 candles has no state (shown "—", takes *with, normal*). The candles sync keeps 10 000 D1 by default, so only a newly activated pair could hit it.
- Backfill cost: one pass over the stored days at start (H1 + D1 candles per pair and day); logged with its count.

## Mockup

https://claude.ai/artifact/VDB9AMG81Pr6Yap2zeUXYD — artboards: 1 Watchlist with the D1 column and the variant without Target · 2 strategy settings panel (⚙) and its confirmation · 3 variants panel with name, From and pairs · 4 mobile (cards with the D1 chip, settings panel).
