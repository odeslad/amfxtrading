# 065 — Daily notebook · Verification

| Task | Mechanism | Outcome | Est | Actual |
|---|---|---|---|---|
| 1 | prisma validate + generate + build + schema diff | ✅ | 0.5 SP | 0.25 SP |
| 2 | vitest + lint/typecheck/test/build | ✅ | 2.5 SP | 1 SP |

## Task 1 — [db] notebook tables
- `NotebookNote` (unique `(userId, day)`, `day` as `DATE`), `NotebookNoteTrade` (PK `(noteId, ticket)`, index on `ticket`, cascade from note and trade), `NotebookScreenshot` (unique `fileName`, index on `noteId`, cascade from note); back-relations `User.notebookNotes` and `Trade.notebookLinks`.
- Migration `20261127180000_notebook` written from `prisma migrate diff` against the previous schema; re-running the diff gives the same SQL (`diff` empty).
- `prisma validate` ✅ · `prisma generate` ✅ · `npm run build` ✅.
- Checked `services/trades.ts`: trades are insert-only (`createMany` + `skipDuplicates`), so the cascade from `trades` never removes links in normal operation.

## Task 2 — [backend] notes routes
- `services/notebook.ts` (validation and queries) and `routes/notebook.ts` mounted at `/notebook` under `requireAuth`: `GET /notes?from&to` (≤ 62 days), `GET` / `PUT /notes/:day` (PUT answers 204 when the note is deleted for being empty), `GET /trades?day` or `?from&to&q` (≤ 31 days, ≤ 200 rows).
- `services/notebook.test.ts`, 12 tests ✅: day and range validation (impossible dates, reversed, over the limit), text and ticket limits, unknown ticket → 400 before any write, upsert keyed by user and day with links replaced, auto-delete when empty, empty note with screenshots kept, every read filtered by the user, result = profit + swap + commission.
- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm test` ✅ (33 files, 265 tests) · `npm run build` ✅.
