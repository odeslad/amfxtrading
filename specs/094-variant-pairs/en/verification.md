# 094 — One pair list per variant · Verification

| Task | Mechanism | Result | Evidence | Est | Actual |
|---|---|---|---|---|---|
| 1 | prisma generate + rehearsal | ✅ | `prisma generate` ok. Rehearsed on production in `BEGIN … ROLLBACK`: the only variant left (demo, id 2, used by demo on and darwinex off) gets 6 pairs — AUDUSD, EURUSD, GBPUSD, NZDUSD, USDCAD, USDJPY — from the demo broker's list. The darwinex variant no longer exists (deleted by the user), so its "21 pairs" case did not occur. | 0.75 | 0.5 |
| 2 | lint + typecheck + test | ✅ | `npm run lint`, `npm run typecheck` and `npm run build` clean; vitest 399 (the known flaky pipe-reader test passed on rerun). New tests: compose on `pairs`, `parseVariant` refuses an empty list, a non-cross and a repeated pair, the engine trades `EURUSD.r` when EURUSD is in the variant, a pair outside the variant is skipped. `PUT /engine/settings/:broker`, `parseAccountSettings`, `settingsText`, `saveAccountSettings` and `splitAccountSettings` removed; `GET /engine/settings` keeps `pairsOff`, derived as the crosses outside the variant. | 1.5 | 1 |
| 3 | prisma generate + build | ✅ | `prisma generate`, `npm run build` and `npm run typecheck` clean; nothing reads `pairsOff` from the table any more. | 0.25 | 0.1 |
