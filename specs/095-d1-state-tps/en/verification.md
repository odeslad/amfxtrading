# 095 — D1 state and a TP per case · Verification

| Task | Mechanism | Result | Evidence | Est | Actual |
|---|---|---|---|---|---|
| 1 | prisma generate + build + rehearsal | ✅ | `prisma generate` and `npm run build` ok. Rehearsed on production in `BEGIN … ROLLBACK`: the three `ALTER TABLE` apply; day-trading gets its four TPs at 0 (Off); 10 321 stored signals, none with a direction yet (task 2 backfills them). | 0.5 | 0.25 |
| 2 | lint + typecheck + test | ✅ | `npm run lint` and `npm run typecheck` clean; vitest 406/406. New: `d1-state.test.ts` (four states, unknown below 200 closed days, four cases with sells mirrored, unknown → with, normal) and `backfill-cases.test.ts` (direction from the H1 EMAs closed by the cross, null before them). Rows carry `d1State` and `daySignals[].direction`; the signal detail carries `d1State`; stored days save `direction` / `d1State` and Stats return them; the engine hears `d1State` with each pair's signals. The row carries the state once (not on every signal): it is the same for every signal of the pair that day. Backfill runs once at start, before the missing-days fill, and logs its count. | 2.5 | 1.5 |
