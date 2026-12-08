# 094 — One pair list per variant · Verification

| Task | Mechanism | Result | Evidence | Est | Actual |
|---|---|---|---|---|---|
| 1 | prisma generate + rehearsal | ✅ | `prisma generate` ok. Rehearsed on production in `BEGIN … ROLLBACK`: the only variant left (demo, id 2, used by demo on and darwinex off) gets 6 pairs — AUDUSD, EURUSD, GBPUSD, NZDUSD, USDCAD, USDJPY — from the demo broker's list. The darwinex variant no longer exists (deleted by the user), so its "21 pairs" case did not occur. | 0.75 | 0.5 |
