# 092 — Strategies and variants (backend) · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | prisma generate + migration on a copy | `prisma validate` · `prisma generate` · the migration run on production inside `BEGIN … ROLLBACK` (nothing kept) | ✅ schema valid, client generated; `strategy_settings` = DEMO's (pause 22:45–01:00, spread 2×/10 m); variants `darwinex` (From 23, Target off, no pairs off) and `demo` (From 23, Target 1.5R, 15 pairs off) with the account pointing to each. Darwinex (off) had pause until 02:00: it takes DEMO's 01:00 | 1 | 0.5 |
