# 080 — Engine tunable rules · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend (with the migration) → frontend.

- [x] 1. [db] Five new `engine_settings` columns with defaults and hand-written migration · **Verify:** `prisma generate` + build + `prisma migrate diff` against production shows only the new columns · **Est:** 0.5 SP
- [ ] 2. [backend] Rules take the settings (risk, pause hours, spread limit and window), route validation and the `settings` log text · **Verify:** vitest (opening hours with other pauses, spread ratio and Off, window, lots with another risk, validation) + lint + typecheck + build · **Est:** 2 SP
- [ ] 3. [frontend] Selects for risk, no-trade hours and spread filter; the fixed box keeps only the 22:45 close, as in the mockup · **Verify:** lint + build · **Est:** 1 SP
- [ ] 4. [infra] Push `master` (backend deploy first, then frontend) and **validate on production**: change each list and see it kept after reload and in the log; the engine follows the new values on its next signals · **Verify:** manual (user validation) · **Est:** 0.25 SP
- [ ] 5. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 4 SP
