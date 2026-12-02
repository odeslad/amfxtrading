# 069 — Week and Month P&L, and Accounts columns · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est / Actual |
|---|---|---|---|---|---|
| 1 | build | `npx prisma generate` · `npm run build` | ✅ | Client generated, tsc clean. Column `TEXT[] DEFAULT ARRAY[]::TEXT[]` like `hiddenBrokers` (Prisma lists produce no NOT NULL, so `migrate diff` stays empty) | 0.5 / 0.25 — copied the spec 024 pattern |
| 2 | vitest + lint + typecheck + build | `npx vitest run` (day-pnl, trading-day) · `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` | ✅ | 21 tests of the two files (3 new for week/month bounds incl. summer and year change; 5 new for stored Monday start, snapshot fallback, late start with older starts, per-period operations, no live day) | 3.5 / 1.5 — the day store already had the shape. Full `npm test`: 289/290, the miss was `notebook-files` timing out under load; alone it passes 11/11 |
| 3 | vitest + lint + typecheck + build | `npx vitest run src/routes/settings.test.ts` · `npm run lint` · `tsc` (src + tests) · `npm run build` | ✅ | 24/24 (3 new: absent keeps the stored value, dedup + canonical order, `broker`/unknown/non-array → 400) | 1 / 0.5 — same pattern as `setupLevels` |
