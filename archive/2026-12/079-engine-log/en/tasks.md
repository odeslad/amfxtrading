# 079 — Engine log · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend (with the migration) → frontend.

- [x] 1. [db] `engine_events` model and hand-written migration · **Verify:** `prisma generate` + build + `prisma migrate diff` against production shows only the new table · **Est:** 0.5 SP
- [x] 2. [backend] `engine-events.ts` (record, list, prune, listener), the engine's `log()` and the settings route record events, `GET /engine/events`, WS `engine_event` · **Verify:** vitest (record + listener, list with broker/before/limit, prune, route validation) + lint + typecheck + build · **Est:** 2 SP
- [x] 3. [frontend] `useEngineEvents` + `EngineLog` under the engine settings, as in the mockup · **Verify:** lint + build + vitest of the event merge + local check against the backend on port 3001 · **Est:** 2 SP
- [x] 4. [infra] Push `master` (backend deploy first, then frontend) and **validate on production**: Desk › Engine shows a `settings` line after a change; on Monday the engine's actions appear live; the account filter and Load older work; mobile cards · **Verify:** manual (user validation) · **Est:** 0.25 SP
- [x] 5. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 5 SP
