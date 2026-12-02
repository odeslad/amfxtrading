# 069 — Week and Month P&L, and Accounts columns · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est / Actual |
|---|---|---|---|---|---|
| 1 | build | `npx prisma generate` · `npm run build` | ✅ | Client generated, tsc clean. Column `TEXT[] DEFAULT ARRAY[]::TEXT[]` like `hiddenBrokers` (Prisma lists produce no NOT NULL, so `migrate diff` stays empty) | 0.5 / 0.25 — copied the spec 024 pattern |
| 2 | vitest + lint + typecheck + build | `npx vitest run` (day-pnl, trading-day) · `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` | ✅ | 21 tests of the two files (3 new for week/month bounds incl. summer and year change; 5 new for stored Monday start, snapshot fallback, late start with older starts, per-period operations, no live day) | 3.5 / 1.5 — the day store already had the shape. Full `npm test`: 289/290, the miss was `notebook-files` timing out under load; alone it passes 11/11 |
| 3 | vitest + lint + typecheck + build | `npx vitest run src/routes/settings.test.ts` · `npm run lint` · `tsc` (src + tests) · `npm run build` | ✅ | 24/24 (3 new: absent keeps the stored value, dedup + canonical order, `broker`/unknown/non-array → 400) | 1 / 0.5 — same pattern as `setupLevels` |
| 4 | build + local check | `npx eslint` (journal, useDisplaySettings) · `npm run build` | ✅ build · ✅ visual (task 6) | Lint clean, build OK. The table and the cards now draw their cells from one column list, so a hidden column disappears from both. Local visual check not run: a local backend has the pipe off and sends no P&L, so the check moves to the production validation (task 6) | 2.5 / 1.5 |
| 5 | build + local check | `npx eslint src/features/settings` · `npm run build` | ✅ build · ✅ visual (task 6) | Lint clean, build OK. New `JournalSettings` (shared `Section` / `Row` / `Toggle`), section Journal after Chart, saved through the existing display autosave; two columns on desktop (column order as in the mockup), one on mobile. Visual check moved to task 6 | 1.5 / 0.75 |
| 6 | manual (user validation) | push `master`: backend alone (`b5f9ff2`, deploy green), then frontend (`7a26336`, deploy green) | ✅ | The user validated Week and Month P&L in Journal › Accounts and the Settings › Journal columns on production | 1 / 0.25 |
| 7 | manual | close and archive | ✅ | — | 0.25 / 0.25 |

**Total**: Est 10.25 SP · Actual 5 SP. Calibration: extending a store that already has the shape (068) costs about half the estimate; the backend tasks were the gap.

Deviation agreed: `hiddenAccountColumns` has no `NOT NULL`, like `hiddenBrokers` (task 1).
