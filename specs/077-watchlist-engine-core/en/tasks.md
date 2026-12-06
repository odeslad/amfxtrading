# 077 — Watchlist engine: core · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: db + backend (engine off by default) → frontend → switch on with DEMO.

- [x] 1. [db] Migration and Prisma models `EngineSettings`, `EngineEntry` · **Verify:** `prisma generate` + build; `prisma migrate diff` against production shows only these tables · **Est:** 1 SP
- [x] 2. [backend] Extract `sendCommand` (per-broker queue, awaitable result) from `routes/commands.ts`; the route keeps its behaviour · **Verify:** existing command tests + new tests of `sendCommand` (result, timeout, cancelled) + lint + typecheck + build · **Est:** 2 SP
- [x] 3. [backend] `engine-rules.ts` (entry order, target price, limit validity, manual change) · **Verify:** vitest of every rule, buy and sell · **Est:** 1.5 SP
- [x] 4. [backend] `engine.ts`: `onPairSignals` hook, new signal → close/cancel + sized order with magic, SL, TP; ticks (limit cancel), positions (fill, gone, manual), day change, off, restart, rejects; `[ENGINE]` log lines · **Verify:** vitest with a fake `sendCommand` (each AC 1–12) + lint + typecheck + build · **Est:** 5 SP
- [ ] 5. [backend] `GET` / `PUT /engine/settings` · **Verify:** route tests (validation 400, saved row) + build · **Est:** 1 SP
- [ ] 6. [frontend] Engine section in the menu and its Settings tab, as in the mockup · **Verify:** `npm run build` + eslint + local check against the backend on port 3001 (engine off) · **Est:** 3 SP
- [ ] 7. [frontend] gear icon and Source filter in the journal, Positions and Orders · **Verify:** `npm run build` + eslint + local check with a trade of the engine magic · **Est:** 2 SP
- [ ] 8. [infra] Push backend, then frontend; **validate on production with DEMO**: switch on; at the next signal of a DEMO pair an order opens (market or limit) with the signal's SL, the TP when Target is set and 0.5% risk; the next signal of the pair closes it and opens the new one; a limit is cancelled when the stop is touched; a manual SL change leaves the trade alone; at 23:00 everything closes; switching off stops new entries; a backend restart keeps managing the open entries; engine trades show the gear icon and the Source filter works · **Verify:** manual (user validation) · **Est:** 1 SP
- [ ] 9. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 16.75 SP
