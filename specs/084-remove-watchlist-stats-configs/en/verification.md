# 084 — Remove the watchlist stats configs · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `npm run lint` · `npm run build` · `npx vitest run` | ✅ clean lint, build OK, 20 tests pass | 0.5 | 0.25 |
| 2 | lint + typecheck + build + vitest | `npm run lint` · `npm run typecheck` · `npm run build` · `npm test` | ✅ all clean, 390 tests pass (4 config tests removed) | 0.25 | 0.25 |
| 3 | prisma generate + build + migrate diff vs production + dry run | `prisma generate` · `npm run build` · `npm test` · `prisma migrate diff --from-schema-datasource` · migration inside BEGIN/ROLLBACK on production | ✅ diff shows only the drop of `watchlist_stats_configs` (with its FK); dry run DROP TABLE OK, table had 0 rows; 390 tests pass | 0.25 | 0.25 |
