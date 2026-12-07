# 085 — Engine mark: managed or released · Tasks

Each task is one conventional commit. Deploy order: backend → frontend.

- [x] 1. [backend] `isEngineManaged`, sync before broadcast, `engineManaged` on WS `positions` and `GET /positions/live` · **Verify:** vitest (new test for `isEngineManaged`) + lint + typecheck + build · **Est:** 1 SP
- [x] 2. [frontend] `EngineMark` `released` state and its use in Positions and Orders (tables and cards) · **Verify:** lint + build + vitest · **Est:** 1 SP
- [ ] 3. [infra] Push backend, then frontend, and **validate on production**: an engine position shows a blue gear; after changing its SL by hand it turns grey · **Verify:** manual (user validation) · **Est:** 0.25 SP
- [ ] 4. [specs] Record Est vs Actual, close and archive · **Verify:** manual · **Est:** 0.1 SP

**Total estimate**: 2.35 SP
