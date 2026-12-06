# 082 — Engine settings per account · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend (with the migration) → frontend right after.

- [x] 1. [db] `engine_account_settings` and the migration that copies today's settings to their accounts and slims `engine_settings` · **Verify:** `prisma generate` + build + `prisma migrate diff` against production shows only these changes · **Est:** 0.5 SP
- [x] 2. [backend] Account settings in the engine, `GET`/`PUT /engine/settings` and `PUT /engine/settings/:broker`, log lines per account · **Verify:** vitest (master off, account off, per-account values, routes) + lint + typecheck + build · **Est:** 2 SP
- [x] 3. [frontend] Master switch, accounts list and the chosen account's settings, as in the mockup · **Verify:** lint + build · **Est:** 1.5 SP
- [ ] 4. [infra] Push `master` (backend, then frontend right after) and **validate on production**: DEMO keeps today's settings and is on; FTMO is off; change an account and see it kept and in the log; master off stops every account · **Verify:** manual (user validation) · **Est:** 0.25 SP
- [ ] 5. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 4.5 SP
