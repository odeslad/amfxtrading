# 080 — Engine tunable rules · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1. [db] Five `engine_settings` columns | generate + build + diff against production | `npx prisma generate` · `npm run build` · `npm run typecheck` · `prisma migrate diff --from-schema-datasource` (production through the tunnel) | ✅ pass | The diff is exactly the migration `20261206180000_engine_tunable_rules`: `riskPct` 0.5, `pauseFrom` 1365, `pauseTo` 120, `spreadRatio` 2, `spreadWindow` 10. Columns in camelCase like the rest of the table. | 0.5 SP | 0.25 SP |
