# 097 — Configurable EMAs and watchlist recompute · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend (with db), then frontend.

- [x] 1. [db] Add the six EMA periods to `strategy_settings` and `periods` to `watchlist_days` (existing days `pre-096`) · **Verify:** `prisma generate` + build + migration applied on a local copy, `prisma migrate diff` empty after deploy · **Est:** 0.5 SP
- [x] 2. [backend] Periods store and pure rules taking the periods (replay, D1 state, live steps, backfill), warm-up from the slow period, legend from the periods · **Verify:** vitest (same results with default periods, a different H1/M5/D1 pair changes them) + build · **Est:** 3 SP
- [x] 3. [backend] Settings accept and validate the six periods; a change updates the store and rebuilds the live pairs · **Verify:** vitest (route: 400 on fast ≥ slow and out of 2–500; merge) + build · **Est:** 1.5 SP
- [ ] 4. [backend] Recompute: every day in memory, one replacing transaction, cancel on a newer change, resume at start on a key mismatch, status in `GET /strategies` · **Verify:** vitest (failure writes nothing, mismatch triggers it) + build + local run against the production DB copy over the tunnel with flags off (timing noted) · **Est:** 3 SP
- [ ] 5. [frontend] EMAs section in Strategy settings (confirm, refused value, progress), labels and legend from the periods, Stats reload after a recompute — as the mockup · **Verify:** lint + build + vitest + local check on the dev stack · **Est:** 2.5 SP
- [ ] 6. [infra] Push `master` (backend first, frontend after its deploy) and validate in production: the first start recomputes the stored days (Stats change, NZDCAD 2026-12-09 without the 05:30 signal); change H1 to 20/48 and back, watching progress, legend, columns and Stats · **Verify:** manual (user validation) · **Est:** 0.5 SP
- [ ] 7. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 11.25 SP
