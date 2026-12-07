# 086 — Engine pairs per account · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | prisma generate + migrate diff vs production + dry run + build | `prisma generate` · `prisma migrate diff --from-schema-datasource` · migration inside BEGIN/ROLLBACK on production · `npm run build` | ✅ diff shows only `ADD COLUMN "pairsOff" TEXT[] DEFAULT ARRAY[]::TEXT[]` (nullable, as Prisma maps lists; the migration matches it); dry run OK, the `demo` row gets `{}`; build OK | 0.25 | 0.25 |
| 2 | vitest + lint + typecheck + build | `npm run lint` · `npm run typecheck` · `npm run build` · `npm test` | ✅ clean; 391 of 392 pass, the known flaky `pipe-reader` timing test failed under load and passes alone; new tests: `pairsOff` parse, log text, "Pair off" skip with the open trade still closed at the next signal | 1 | 0.5 |
| 3 | lint + build + vitest | `eslint src/features/engine` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; pairs from the broker's active symbols (Visibility) | 1.5 | 0.5 |
