# 077 — Watchlist engine: core · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1. [db] Migration and models | generate + build + diff against production | `npx prisma generate` · `npm run build` · `npm run typecheck` · `prisma migrate diff --from-schema-datasource` (production through the tunnel) | ✅ pass | The diff lists only `engine_settings` and `engine_entries` with their indexes. Settings default: off, brokers `{demo}`, From 23, Target 0, spread saving on. Agreed during the task: the engine mark is a blue gear icon instead of an ENG tag (mockup and spec updated). | 1 SP | 0.5 SP |
| 2. [backend] `sendCommand` | vitest + lint + typecheck + build | `npx vitest run` (350 pass) | ✅ pass | `bridge/send-command.ts` holds the per-broker queue and returns the outcome (result, timeout with late watch, write error); `POST /commands` keeps its 202, WS broadcasts and logs on top. 4 new tests: result, timeout, write error, one command at a time per broker. | 2 SP | 0.75 SP |
