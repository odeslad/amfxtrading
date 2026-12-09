# 095 — D1 state and a TP per case · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: db + backend (tasks 1–4, one push) → frontend.

- [x] 1. [db] Add the four TPs to `strategy_settings`, `direction` and `d1State` to `watchlist_day_signals`, `tpCase` to `engine_entries` (additive; the variant's `target` stays for now) · **Verify:** `prisma generate` + backend build + migration rehearsed on production inside `BEGIN … ROLLBACK` · **Est:** 0.5 SP
- [x] 2. [backend] `d1-state.ts` (`d1StateOf`, `caseOf`, `tpOf`); the day replay stamps each signal's D1 state; rows, signal detail, stored days and Stats carry `direction` / `d1State`; one-time backfill of the stored days · **Verify:** lint + typecheck + test (the four states, unknown with few candles, the four cases, backfill direction from the H1 trend) · **Est:** 2.5 SP
- [x] 3. [backend] Strategy settings with the four TPs; the engine places the TP of the signal's case and logs it; the variant body ignores `target`; Engine Stats returns each trade's list `direction` / `d1State` · **Verify:** lint + typecheck + test (engine TP per case, settings parse) · **Est:** 1.5 SP
- [x] 4. [db] Drop `strategy_variants.target` · **Verify:** `prisma generate` + backend build · **Est:** 0.25 SP
- [ ] 5. [frontend] `tpCase.ts`; Watchlist, Stats, signal detail and Engine Stats on the TP of each case; D1 column and mobile chip; `StrategySettingsPanel` with confirmation (gear next to the strategy select); variants panel without Target or strategy settings · **Verify:** lint + build + vitest (`caseOf` / `tpOf`, Stats per case) · **Est:** 3 SP
- [ ] 6. [infra] Push the backend (tasks 1–4) alone: migrations applied, `prisma migrate diff` empty, backfill count in the log, engine running; then the frontend. **Validate on production**: Watchlist rows show the D1 state; setting a TP (confirmed) changes the Watchlist and Stats results of that case; the variants panel has no Target; Engine › Settings and the engine log show the case on a new entry · **Verify:** manual (user validation) · **Est:** 0.5 SP
- [ ] 7. [specs] Est vs Actual in `verification.md` (both languages); close and archive under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 8.5 SP
