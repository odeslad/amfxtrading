# 086 — Engine pairs per account · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | prisma generate + migrate diff vs production + dry run + build | `prisma generate` · `prisma migrate diff --from-schema-datasource` · migration inside BEGIN/ROLLBACK on production · `npm run build` | ✅ diff shows only `ADD COLUMN "pairsOff" TEXT[] DEFAULT ARRAY[]::TEXT[]` (nullable, as Prisma maps lists; the migration matches it); dry run OK, the `demo` row gets `{}`; build OK | 0.25 | 0.25 |
