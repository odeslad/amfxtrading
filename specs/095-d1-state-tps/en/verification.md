# 095 — D1 state and a TP per case · Verification

| Task | Mechanism | Result | Evidence | Est | Actual |
|---|---|---|---|---|---|
| 1 | prisma generate + build + rehearsal | ✅ | `prisma generate` and `npm run build` ok. Rehearsed on production in `BEGIN … ROLLBACK`: the three `ALTER TABLE` apply; day-trading gets its four TPs at 0 (Off); 10 321 stored signals, none with a direction yet (task 2 backfills them). | 0.5 | 0.25 |
