# 104 — A State EA that keeps its pace · Design

Only `ea/HttpBridgeState.mq4` changes (v3.18 → v3.19). The pipe messages, the bridge files and their names stay as they are: the backend and the Commands EA need nothing.

## 1. The 100 ms pass

Today each pass reads, for every pair, the price and `iTime`/`iOpen`/`iHigh`/`iLow` of six timeframes (26 reads per pair, ~390 with 15 pairs).

New pass:

- **Price:** `MarketInfo(MODE_BID/ASK)` per pair, as today (2 reads per pair).
- **Current candles kept by the EA:** a per-pair, per-timeframe state `{ time, open, high, low }`.
  - Each pass: `high = max(high, bid)`, `low = min(low, bid)` (MT4 builds its bars from the bid too).
  - **New candle** for M5, M15, H1, H4 and D1: the bar start is `TimeCurrent() - TimeCurrent() % seconds`. When it moves past the stored `time`, the state restarts at that time with `open = high = low = bid`. `TimeCurrent()` is the time of the last server tick, so a closed market never opens phantom candles.
  - **W1** (weeks do not start on a multiple of 7 days) only changes on the correction below.
  - **Correction once a second:** the EA reads the six timeframes from MT4 (`iTime`/`iOpen`/`iHigh`/`iLow`) for all pairs and overwrites its state. That is ~360 reads a second instead of ~3 900.
- **Message:** same fields, same order, same rounding as today. Built with `StringAdd` instead of `+=` chains of temporaries.

Effect on the backend: the `<tf>_time` change that marks a closed candle (spec 025) now arrives exactly at the boundary instead of on MT4's first tick of the new bar; the closed candle is still saved from the last tick and corrected by the EA's file. Between corrections, a high or low the EA did not see (a spike inside 100 ms) shows up within 1 s.

## 2. File work in small pieces

Today, once every `STATE_EVERY_S` (60 s), one pass writes `positions.json`, `account.json`, `history.json` and 90 candle files of 100 bars.

New:

- Every 60 s a **round** starts: `account.json` in the first pass, then **one candle file per pass** (pair × timeframe, 100 bars as today). 90 files take 90 passes, about 9 s.
- `history.json`: only when `OrdersHistoryTotal()` changes (already done today, with `HISTORY_MIN_GAP_S`) and once at start (the full export). The periodic rewrite goes.
- `positions.json`: removed (nobody reads it; noted as pending since spec 050).
- The broker symbol list (spec 056): unchanged; it is only written when its size changes.
- Start: the full candle history is still written in `OnInit`, as today.

## 3. Slow pass log

`OnTimer` measures itself with `GetMicrosecondCount()`. A pass over 300 ms prints `[STATE] Slow pass <ms> ms | broker: <name>`, at most once every 10 s (with the worst one since the last line).

## Data flow

Unchanged: EA → pipe (ticks 100 ms, positions and account 1 s) → backend; EA → `bridge/*.json` → file watcher (5 s).

## Alternatives considered

- **Read only the higher timeframes once a second** (M5/M15 every pass): ~150 reads per pass. Simpler, but still depends on MT4's answers in every pass.
- **A third EA for the files:** finest isolation, but one more EA on 11 terminals, each on its own chart. Kept for later if the slow pass log blames the files.

## Deploy

The pipeline compiles and distributes the EA and reloads the terminals through AMFX-Watchdog. No backend deploy.

## Risks

- **Candle mismatch between corrections:** at most 1 s; the closed candles in the DB still come from MT4's files.
- **D1 boundary:** MT4's D1 starts at 00:00 broker time, which is what `TimeCurrent() % 86400` gives; the 1 s correction fixes any broker that differs.
- **A wrong state after a config change:** the pair list is rebuilt and the state of new pairs starts from the next correction.

## Rollback

If the new EA misbehaves (wrong candles, silences, slow passes), go back to v3.18:

- **What v3.18 does:** reads the price and the six timeframes' candle from MT4 on every 100 ms pass; writes all files in one pass every 60 s. Last commit: `e9c2e5c` (`feat(ea): send and sync the weekly timeframe`).
- **How:** `git revert` the spec 104 EA commits (or `git checkout e9c2e5c -- ea/HttpBridgeState.mq4` and commit), then push: the EA pipeline compiles, distributes and reloads the terminals. No backend or DB change to undo.
- **What to watch to decide:** the load meter (`pipe_samples`: batches per minute and `maxGapS`), the chart's current candle against MT4, and the `Slow pass` lines in the Experts tab.
