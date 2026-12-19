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
