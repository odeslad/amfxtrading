# 101 — Measure the news freeze · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <production> --to-schema-datamodel` | ✅ | The diff against production is exactly the migration: the five nullable columns on `server_samples` and the `pipe_samples` table with its primary key. | 0.5 | 0.25 |
