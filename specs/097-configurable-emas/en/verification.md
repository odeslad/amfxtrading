# 097 — Configurable EMAs and watchlist recompute · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma format`, `prisma generate`, `npm run build`; `prisma migrate diff --from-url <production over tunnel> --to-schema-datamodel` | ✅ | The diff against production is exactly the migration's two `ALTER TABLE`s. `prisma format` also realigned whitespace in other models, with no semantic change (`git diff -w` shows only the 8 new lines). The empty diff after deploy is checked in task 6. | 0.5 | 0.25 |
| 2 | vitest + build | `npm run lint`, `typecheck`, `build`, `npx vitest run` | ✅ | 415 tests pass. New: `periods.test.ts` (key, comparison, warm-up, legend); a replay with the default periods equals the one without them, and other H1/M5 periods change the EMAs; the D1 state follows the periods it is given. Default periods keep the old warm-up (300 candles, 600 days), so results do not change until a period changes. | 3 | 1.5 |
