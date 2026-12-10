# 101 — Measure the news freeze · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <production> --to-schema-datamodel` | ✅ | The diff against production is exactly the migration: the five nullable columns on `server_samples` and the `pipe_samples` table with its primary key. | 0.5 | 0.25 |
| 2 | vitest + lint + build | `npx vitest run`, `npm run lint`, `npm run build` | ✅ | 5 new tests (447 in total): pipe messages counted by kind with the longest gap; counts reset each minute and a gap carried across it; a broker silent all minute reports its silence (61 s); WS skips and cuts counted then reset; a skipping client logs at most once a minute. `pipe-reader` feeds the meter on each parsed line; WS skip and cut lines and connect/disconnect lines carry the ISO time. | 1.5 | 0.5 |
| 3 | vitest + lint + build | `npx vitest run`, `npm run lint`, `npm run build` | ✅ | 1 new test (448 in total): `readBackendLoad` returns the backend CPU, loop delay and the load meter minute; `saveMinute` writes the sample with the five new figures and the pipe rows in one transaction; prune deletes both tables at 7 days. | 1 | 0.5 |
