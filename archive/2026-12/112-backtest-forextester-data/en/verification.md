# 112 — Forex Tester history in Backtest · Verification

## Task 1 — `services/forextester.ts` · ✅ pass

- **Mechanism:** vitest + lint + typecheck + build.
- **Commands** (in `backend/`): `npx vitest run src/services/forextester.test.ts` · `npm run lint` · `npm run typecheck` · `npm run build` · `npx vitest run`.
- **Evidence:** 29 tests of the new file pass (a good line, 12 kinds of bad line, the offset on both sides of the March and November changes and in 2015, the two hours checked against FTMO, the week opening on Monday 00:00 in both seasons, H4 blocks from 00:00, a D1 per date with no Sunday, W1 on the Sunday before its Monday, short groups kept, input left untouched, candles out of order rejected). Lint clean, typecheck OK, build OK, whole suite 538 tests in 59 files pass.
- **Est vs Actual:** 2 SP vs 1 SP — three small pure functions, no surprise in the files.

## Task 2 — `scripts/load-forextester.ts` · ✅ pass

- **Mechanism:** build + dry run on the real files (nothing written to any database).
- **Commands** (in `backend/`): `npm run lint` · `npm run build` · `npx tsx scripts/load-forextester.ts --dry-run` · the same on a folder with only the 15 minute file · the same on a folder whose 15 minute file ends with a line with the high below the low · a one-off check of the converted candles.
- **Evidence:**
  - Dry run on `data/forextester/five`: M5 871 723, M15 290 623, H1 72 665, H4 18 570, D1 3 102, W1 623 candles; M5 from 2015-01-02 00:00 to 2026-12-01 01:55 in stored time; W1 from 2014-12-28 to 2026-11-29.
  - No H1, H4 or D1 candle on a Saturday or Sunday in the twelve years, and every W1 on a Sunday: the offset rule holds on every time change of the files. H4 only at 00, 04, 08, 12, 16 and 20.
  - H1 stored 2026-07-06 08:00 = 1.14328 / 1.14332 / 1.14228 / 1.14235 and 2026-01-19 09:00 = 1.16277 / 1.16412 / 1.16229 / 1.16259, the lines checked in the design (FTMO: 1.1433 / 1.14332 / 1.14229 / 1.14237 and 1.16282 / 1.16415 / 1.1623 / 1.1626).
  - D1 built for 2026-07-06 = 1.14378 / 1.1445 / 1.14083 / 1.14411; FTMO's stored D1 of that day = 1.1433 / 1.14449 / 1.14085 / 1.14404.
  - Folder without the 5 minute and 1 hour files: stops with both names, exit 1. Bad line: stops with `eurusd_15m.csv line 51: high and low do not contain the candle`, exit 1.
  - `git check-ignore` confirms `data/forextester/` is ignored. Lint clean, build OK.
- **Note:** `tsc -p scripts/tsconfig.json` reports TS6059 (`rootDir`) for every script that imports from `src/`, the existing ones included; it is not part of the checks and the scripts run with `tsx`.
- **Est vs Actual:** 1.5 SP vs 1 SP.

## Task 3 — data providers out of Swing and the watchlist, spread · ✅ pass

- **Mechanism:** vitest + lint + typecheck + build, plus the two filtered queries run read-only against production.
- **Commands** (in `backend/`): `npm run lint` · `npm run typecheck` · `npm run build` · `npx vitest run` · a one-off script through the tunnel with the two queries, with and without the filter.
- **Evidence:** suite 545 tests in 60 files pass (7 new: `isDataProvider`; `swingPairs()` without the provider; `missingDays()` passes the providers to both forms of its query; `firstSpread` with no broker, one, several in either order and one with old ticks). Lint clean, typecheck OK, build OK. Against production, read-only: the day query answers the same 10 days since 10 Dec with and without the filter, and the pair query the same 13 pairs on 17 Dec — the SQL is valid and changes nothing while the provider has no candles.
- **Deviations agreed in the design document:** the module is `src/services/data-providers.ts` (`src/config.ts` is a file); a third list was found and filtered, `candleDaysSince()` of the watchlist store.
- **Not covered by a test:** the `notIn` filter of `replayPairsOfDay()` (the function is private and its test file mocks the database away); it is the typed Prisma filter checked by the production query above.
- **Est vs Actual:** 1.5 SP vs 1.25 SP.

## Task 4 — `forextester` in the Backtest selector · ✅ pass (build) · 🕐 manual check moved to task 5

- **Mechanism:** build; the manual check on the local stack was moved to production by the user (19 Dec 2026): in task 5 the frontend is deployed before the candles are loaded and the selector is looked at there.
- **Commands** (in `frontend/`): `npm run build` · `npm run lint`.
- **Evidence so far:** build OK, lint clean. `BacktestPage.tsx` asks `GET /symbols?broker=forextester` through the existing `useChartSymbols` hook and appends `forextester` to the broker list only when the answer has pairs; the name is the constant `BACKTEST_PROVIDER` of `features/backtest/provider.ts`. Production has no `forextester` candles today (the H1 broker list of the design check), so that request answers an empty list.
- **Manual steps (in task 5, on production, before the load):** open Backtest: the broker selector shows only the real brokers, in the same order as before, and a saved session opens as before.
- **Est vs Actual:** 0.75 SP vs 0.25 SP — one hook call and a list; no local stack.

## Task 5 — deploy, load and validation on production · ✅ pass (validated by the user on 19 Dec 2026)

- **Mechanism:** manual (user validation), after the deploy and load checks below.
- **Backend deploy:** no pipeline running; push `d691b5a1..c81d25f0` (the two closing commits of spec 111, the spec and tasks 1 to 3); pipeline 50457847065 ✅ in 3 min 5 s; `/health` degraded only by solidary isa; `/version` backend 404.
- **Frontend deploy:** push `c81d25f0..a1f73163`, pipeline ✅ in 1 min 50 s. The user confirmed, before the load, that the Backtest selector showed only the real brokers (the manual check of task 4).
- **Load:**
  - First try, from the PC through an SSH tunnel: the connection was closed by the server after about 90 seconds. The transaction was left open server-side (`idle in transaction`) and was closed with `pg_terminate_backend`; nothing was written (0 `forextester` candles, the 13 real brokers with the same counts).
  - Second try, on the server as a detached process: it died when the SSH session that started it closed. Nothing written.
  - Third try ✅: the three CSV files copied to `C:\amfxtrading\data\forextester\five` (SHA-256 equal to the local files), dry run on the server with the same counts, then the load with the session kept open: M5 871 723, M15 290 623, H1 72 665, H4 18 570, D1 3 102, W1 623.
  - Second run ✅ in 108 s: the same six counts, no open transaction.
- **Other brokers untouched:** candles per broker before 19 Dec, counted before the first try and after each run: identical for the 13 real brokers.
- **Hours against FTMO** (H1, same high and low within 1.5 pips, five days from each Monday): 20 Oct 2025 116 of 117 · 27 Oct 2025 (Europe changed, New York not yet) 115 of 117 · 3 Nov 2025 118 of 118 · 2 Mar 2026 114 of 118 · 9 Mar 2026 (New York changed, Europe not yet) 114 of 117 · 30 Mar 2026 113 of 117 · 6 Jul 2026 117 of 120. Shifted one hour either way the same weeks match 4 to 16 hours.
- **D1 against FTMO**, week of 9 Mar 2026: highs and lows equal to the fourth decimal on the five days. Monday's open differs (1.15241 vs 1.15442): `forextester` starts that week at 03:00 and FTMO at 00:00, the limitation accepted in the design.
- **Unrelated, seen on the deploy:** `/version` answered `"ea": 0` (the count of `ea` commits failed at that start; the warning is in the log 6 times in about a thousand starts). A restart of the backend, asked by the user, brought it back to 53. A fix was proposed apart from this spec.
- **Deviation:** the loader runs on the server, not through the tunnel (recorded in the design).
- **Steps for the user:** Backtest › `forextester` last in the broker selector with EURUSD · a typed date of 2016 and Random start a session · the daily chart has no Sunday candles and its hours match a real broker's on a recent day · a Monday before July 2026 shows no drawn gap · open a position, step, save, reload and reopen · `forextester` absent from Charts, Journal › Accounts, Settings › Data and Visibility, Swing and Watchlist.
- **User validation:** confirmed on the deployed app on 19 Dec 2026 ("cuadra").
- **Est vs Actual:** 1.5 SP vs 1.75 SP — two failed tries of the load before running it on the server.

## Task 6 — close · ✅ pass

- Final builds: `backend` `npm run build` OK · `frontend` `npm run build` OK.
- **Est vs Actual:** 0.25 SP vs 0.25 SP.

## Est vs Actual

| Task | Est | Actual |
|---|---|---|
| 1. Read the files in broker time | 2 | 1 |
| 2. Loader | 1.5 | 1 |
| 3. Out of Swing and the watchlist, spread | 1.5 | 1.25 |
| 4. Backtest selector | 0.75 | 0.25 |
| 5. Deploy, load and validation | 1.5 | 1.75 |
| 6. Close | 0.25 | 0.25 |
| **Total** | **7.5** | **5.5** |

**Calibration:** pure functions over a file format already checked in the design cost half of what was estimated; a bulk write to production costs more than its estimate until it has run once.

## Deviations agreed

- 5 decimal files of `data/forextester/five` instead of the 4 decimal ones first given; only M5, M15 and H1 are read, and H4, D1 and W1 are built.
- No mockup: approved by the user, the selector gains one option.
- `src/services/data-providers.ts` instead of `src/config/data-providers.ts`; a third list filtered (`candleDaysSince()`).
- The manual check of task 4 was done on production, before the load.
- The loader runs on the server, not through the tunnel.

## Left pending

- The first two or three hours of each week are missing until June 2026 (accepted limitation of the files).
- `/version` can answer `"ea": 0` after a start; a fix was proposed apart from this spec.
- `scripts/import-histdata.ts` loads third-party history into real brokers, against today's rule; removing it is the user's decision.
- The three CSV files stay on the server in `C:\amfxtrading\data\forextester\five` for a future reload.
