# 097 — Configurable EMAs and watchlist recompute · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma format`, `prisma generate`, `npm run build`; `prisma migrate diff --from-url <production over tunnel> --to-schema-datamodel` | ✅ | The diff against production is exactly the migration's two `ALTER TABLE`s. `prisma format` also realigned whitespace in other models, with no semantic change (`git diff -w` shows only the 8 new lines). The empty diff after deploy is checked in task 6. | 0.5 | 0.25 |
