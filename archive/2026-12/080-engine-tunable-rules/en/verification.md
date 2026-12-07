# 080 — Engine tunable rules · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1. [db] Five `engine_settings` columns | generate + build + diff against production | `npx prisma generate` · `npm run build` · `npm run typecheck` · `prisma migrate diff --from-schema-datasource` (production through the tunnel) | ✅ pass | The diff is exactly the migration `20261206180000_engine_tunable_rules`: `riskPct` 0.5, `pauseFrom` 1365, `pauseTo` 120, `spreadRatio` 2, `spreadWindow` 10. Columns in camelCase like the rest of the table. | 0.5 SP | 0.25 SP |
| 2. [backend] Rules take the settings | vitest + lint + typecheck + build | `npx vitest run` (387 pass; `pipe-reader` timed out once under load and passed alone) · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ pass | `engine-rules.ts`: option lists, `inOpeningHours(crossAt, pauseFrom, pauseTo)`, `spreadTooWide(spread, average, ratio)` (0 = Off), `clockText`. `engine.ts`: spread kept 30 min and averaged over the chosen window, lots with `riskPct`, skip text with the chosen hours. Route validates the five fields against the lists; a missing field takes its default, so the screen from before this spec still saves until the frontend ships. `settingsText` adds risk, pause and spread. 7 new tests. | 2 SP | 1 SP |
| 3. [frontend] Tunable rules on the screen | lint + build | `npm run lint` · `npm run build` | ✅ pass | `engineOptions.ts` (lists as the backend checks them); Risk per 1R, No new trades (from/until) and Spread filter (limit/window, window disabled with Off) as `Select`s saved at once; the fixed box keeps only the 22:45 close. Checked on production (task 4): the local backend has no DEMO and the columns needed the backend deploy first. | 1 SP | 0.5 SP |

## Close

- Task 4 — validation on production: ✅ validated by the user on 2026-12-07 (the engine traded DEMO that day: 36 trades). Est 0.25 SP · Actual 0.25 SP.
- Task 5 — close and archive: ✅. Est 0.25 SP · Actual 0.25 SP.

**Total**: Est 4 SP · Actual 2.25 SP. Calibration: implementation ran at about 50% of the estimate; validation waited for live market data.
