# 107 — Swing EMA gap filter · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <production> --to-schema-datamodel` | ✅ | Generate and build clean. The diff against production (read-only tunnel) is exactly the migration: `strategy_settings."emaGapMin"` and `"emaGapMax"`, double, nullable, no default. | 0.25 | 0.25 |
