# 086 — Engine pairs per account · Tasks

Each task is one conventional commit. Deploy order: db + backend (one push) → frontend.

- [x] 1. [db] Add `pairsOff` to `engine_account_settings` · **Verify:** `prisma generate` + `prisma migrate diff` against production shows only the new column + dry run in a rolled-back transaction · **Est:** 0.25 SP
- [ ] 2. [backend] `pairsOff` in settings, parse, log text and the "Pair off" skip · **Verify:** vitest (parse, skip, entry still ended) + lint + typecheck + build · **Est:** 1 SP
- [ ] 3. [frontend] Pairs row with chips, All / None, and the Pairs column · **Verify:** lint + build + vitest · **Est:** 1.5 SP
- [ ] 4. [infra] Push db + backend, then frontend, and **validate on production**: turn a pair off in DEMO, see "14 of 21 on" and the column, its next signal logged "Pair off" · **Verify:** manual (user validation) · **Est:** 0.25 SP
- [ ] 5. [specs] Record Est vs Actual, close and archive · **Verify:** manual · **Est:** 0.1 SP

**Total estimate**: 3.1 SP
