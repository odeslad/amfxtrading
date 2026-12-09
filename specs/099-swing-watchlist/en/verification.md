# 099 — Swing strategy and its watchlist · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <production> --to-schema-datamodel` | ✅ | The diff against production is exactly the migration: `swing_trades` and its two indexes. | 0.5 | 0.25 |
