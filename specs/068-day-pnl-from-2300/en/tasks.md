# 068 — Day P&L since 23:00 · Tasks

Each task is one conventional commit. The project must build after every task. Deploy order: backend (with db) → frontend → backend cleanup.

- [ ] 1. [db] `account_day_starts` table: model and additive migration · **Verify:** prisma generate + `migrate diff` + backend build · **Est:** 0.25 SP
- [ ] 2. [backend] Trading day, start equity store, operation instants and `dayPnl` in the `account` message, next to `closedToday`; docs updated · **Verify:** vitest (summer/winter and change days, rollover, restart, late first reading, invalid equity, failed insert, deposits with broker offset, deployment day) + lint/typecheck/test/build · **Est:** 2.5 SP
- [ ] 3. [frontend] Accounts shows the `dayPnl` of the message · **Verify:** eslint + build · **Est:** 0.25 SP
- [ ] 4. [infra] Push (backend alone first; frontend when the user asks) and **validate on production**: before 23:00 the old figure; after 23:00, starts near zero, moves with Equity, an overnight position counts only its change, also after closing it; a backend restart keeps the figure · **Verify:** manual (user validation) + stored starts of every live broker · **Est:** 0.5 SP
- [ ] 5. [backend] Remove `closedToday`, its store and the deployment-day transition, once validated; docs updated · **Verify:** vitest + lint/typecheck/test/build + deploy green · **Est:** 0.5 SP
- [ ] 6. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 4.25 SP
