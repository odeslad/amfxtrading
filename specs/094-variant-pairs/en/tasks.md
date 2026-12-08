# 094 — One pair list per variant · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: db + backend (tasks 1–3, one push) → frontend.

- [x] 1. [db] Add `strategy_variants.pairs` and fill it from `pairs_off` (AC 3); `pairs_off` stays for now · **Verify:** `prisma generate` + migration rehearsed on production inside `BEGIN … ROLLBACK` (demo variant → 6 pairs, darwinex → 21) · **Est:** 0.75 SP
- [x] 2. [backend] `CROSSES` / `crossOf`; variants API on `pairs`; compose and engine skip on the variant's pairs; remove `PUT /engine/settings/:broker` · **Verify:** lint + typecheck + test (compose, engine skip with a suffixed symbol, API refuses an empty list) · **Est:** 1.5 SP
- [ ] 3. [db] Drop `strategy_variants.pairs_off` · **Verify:** `prisma generate` + backend build · **Est:** 0.25 SP
- [ ] 4. [frontend] Update artboard 2 of the mockup; one pair block in the variants panel; Engine table on visible brokers with the variant's pairs; watchlist and Stats on `pairs`; pencil hint and button spacing · **Verify:** lint + build + vitest · **Est:** 1.5 SP
- [ ] 5. [infra] Push the backend (tasks 1–3) alone, check `prisma migrate diff` empty and the engine log; then the frontend. **Validate on production**: Desk › Watchlist with demo shows only its 6 pairs on every broker; the variants panel has one pair block; Engine › Settings lists darwinex and demo with the same pair list of their variant; the 093 checks (strategy bar, variant picker, Stats, Engine variant per account) · **Verify:** manual (user validation) · **Est:** 0.5 SP
- [ ] 6. [specs] Est vs Actual in `verification.md` (both languages); close and archive 094 and 093 under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 4.75 SP
