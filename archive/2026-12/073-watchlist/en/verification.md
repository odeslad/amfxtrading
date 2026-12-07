# 073 — Watchlist · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est / Actual |
|---|---|---|---|---|---|
| 1 | vitest + CI checks | `npx vitest run src/watchlist` · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ | 9 tests pass: live EMA step, trend / side / zone helpers, bullish entry with 2 signals, price past the EMA 48 keeps the pair, a touch with M5 in favour is ignored, bearish entry, H1 flip drops the pair, candles before the day do not count, too few candles give nothing. Rules checked against the user's USDCAD chart of 2026-12-03 (arrows at ~00:40, ~06:30, ~10:25 match the plain cross rule; no filter needed); a run on real candles follows in task 2 | 2.5 / 0.75 |
| 2 | vitest + CI checks + real candles | `npm test` (whole backend) · `npm run lint` · `npm run typecheck` · `npm run build` · replay of today's USDCAD candles from production (DB tunnel, read only) | ✅ build and tests · 🕐 production (task 4) | All backend tests pass (13 in `watchlist/`). `watchlist.ts` rebuilds each pair from its candles when first seen and 3 s after every M5 close (one queue), adds a pair live between closes, the day is the broker's D1 candle (23:00 Madrid); `GET /watchlist`, WS `watchlist` each second on change; behind `features.alerts`. Real-candle replay of darwinex USDCAD for 2026-12-04 (broker day): entry 00:35, signals 01:45, 05:00, 07:35, 11:25 (closes, broker time). The user's arrows had no 05:00 one: agreed rule change (a new signal needs a new touch of the zone), replayed again → entry 00:35, signals at 01:45, 07:35, 11:25 = 00:40, 06:30, 10:20 on the chart, matching the arrows. Requirements AC 3 and the design updated | 2.5 / 1.25 |
| 3 | build | `npm run build` · `npx eslint` (features/watchlist, app) | ✅ build · 🕐 visual (task 4) | Build and lint clean. `/watchlist` with Tabs Watchlist | Schemas (`?tab=schemas`), `/schemas` redirects there, menu entry Watchlist. `useWatchlist`: `GET /watchlist` + WS `watchlist` + reload on resync. Table per the mockup (against first, then closest to crossing; gold / green badges; empty state; cards on mobile). Deviation: the shared `Table` has no row click, so the pair name (desktop) and the whole card (mobile) are the link to the chart on M5. Not opened in a browser locally | 2.5 / 0.75 |

**Adjustment after the first deploy (agreed with the user)**: the list respects the broker and pair visibility of Settings (hidden brokers and pairs not shown), and a broker selector (All brokers or one, remembered per device) sits above it. Frontend only; `npm run build` and ESLint clean.

**Second adjustment (agreed with the user)**: every column of the table sorts (click: ascending, again: descending, a third time: back to the default order, remembered per device; ties keep the default order). Mobile cards keep the default order. Frontend only; `npm run build` and ESLint clean.

**Third adjustment (agreed with the user)**: R column (AC 11). Backend: `signalStop` / `rMultiple` and `lastSignal` in the replay, `r` in each row; 19 watchlist tests, whole backend `npm test` (313), lint, typecheck and build clean. Real candles, darwinex USDJPY 2026-12-04: stop 160.733 against 160.730 drawn by the user (first version took the deepest EMA 12 point and gave 160.657; changed to the last valley). The cross is taken one candle after the user's (07:45 instead of 07:40 on the chart: at 07:40 the EMA 12 was still 0.01 pip below the EMA 24); the user chose to keep the strict cross. Frontend: R column (sortable) and R field on the cards; build and ESLint clean.

**Fourth adjustment (agreed with the user)**: the R never goes below -1. A signal whose stop is reached (a later M5 candle in the replay, or a live bid) stays at -1R while M5 is with the trend and shows empty (—) once M5 is against it. 20 watchlist tests, whole backend suite (314), lint, typecheck and build clean. Backend only.

**Fifth adjustment (agreed with the user)**: rows carry `riskPips` (1R) and `resultPips`; the table adds the 1R and Pips columns (sortable) and the cards show R · pips; R coloured from 1R (gold) and 2R (green); signals coloured 1 green, 2 orange, 3+ red. AUDCAD check: entry 0.94348, stop 0.94577, 1R 22.9 p, 2.36R, +54.1 p (the user confirmed the entry rule). The user kept the H1 EMA 24 / 48 for the zone (not the M5 EMA 288 / 576 of their chart template). Backend 21 watchlist tests, typecheck, lint, build; frontend build and ESLint clean.

**Sixth adjustment (agreed with the user)**: MFE of the last signal (`advanceSignal` moves the best price on every later candle and live tick, then marks the stop; frozen after it); rows carry `mfeR` / `mfePips`; MFE and MFE pips columns (sortable, R colours) and MFE on the cards. Backend 22 watchlist tests, typecheck, lint, build; frontend build and ESLint clean.

## Close

- Task 4 — validation on production: ✅ validated by the user on 2026-12-07 (the engine traded DEMO that day: 36 trades). Est 1 SP · Actual 1 SP.
- Task 5 — close and archive: ✅. Est 0.25 SP · Actual 0.25 SP.

**Total**: Est 8.75 SP · Actual 4 SP. Calibration: implementation ran at about 37% of the estimate; validation waited for live market data.
