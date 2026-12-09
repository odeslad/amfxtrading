# 099 — Swing strategy and its watchlist · Tasks

Each task is one conventional commit. The project must build after every task. Deploy order: backend only (db with it).

- [x] 1. [db] `swing_trades` table and migration · **Verify:** `prisma generate` + build + `migrate diff` against production shows only the new table · **Est:** 0.5 SP
- [x] 2. [backend] `replaySwing`: entry on the H1 cross allowed by the D1 state, stop, TP by D1 case, stop before TP, EMA exit after 2 higher daily lows, MFE, crosses ignored while open · **Verify:** vitest (each rule, buys and sells) + build · **Est:** 3 SP
- [x] 3. [backend] Swing in the catalog (unlisted), `ensureSwing` (settings with swing defaults, default variant), settings route split by strategy · **Verify:** vitest (route: a swing change never touches the day trading watchlist; validation) + build · **Est:** 1.5 SP
- [x] 4. [backend] Swing store: `rebuildPair` on each H1 close, `recomputeSwing` on EMA/TP changes and at start on a key mismatch, newer run wins · **Verify:** vitest + build + read-only local replay of every pair against production over the tunnel (trade count and timing noted) · **Est:** 2.5 SP
- [x] 5. [backend] `/swing/trades` and `/swing/open` with the live R · **Verify:** vitest (route) + build · **Est:** 1 SP
- [x] 6. [infra] Push `master` (backend deploy alone) and validate in production: the first start fills `swing_trades`; the user checks a few trades from `/swing/trades` (shown by Claude as a table) against the chart · **Verify:** manual (user validation) · **Est:** 0.5 SP
- [x] 7. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 9.25 SP
