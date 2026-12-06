# 083 — Engine stats · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend → frontend.

- [x] 1. [backend] `getEngineStats` and `GET /engine/stats` · **Verify:** vitest (R from fill and signal risk, money, list R joined, range and broker, open trades left out, query validation) + lint + typecheck + build · **Est:** 2 SP
- [ ] 2. [frontend] Engine › Stats tab as in the mockup · **Verify:** lint + build + vitest of the figures · **Est:** 2 SP
- [ ] 3. [infra] Push `master` (backend first, then frontend) and **validate on production** after the engine has traded: figures match the journal's engine trades; the List row matches the watchlist stats for the same days · **Verify:** manual (user validation) · **Est:** 0.25 SP
- [ ] 4. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 4.5 SP
