# 065 — Daily notebook · Verification

| Task | Mechanism | Outcome | Est | Actual |
|---|---|---|---|---|
| 1 | prisma validate + generate + build + schema diff | ✅ | 0.5 SP | 0.25 SP |

## Task 1 — [db] notebook tables
- `NotebookNote` (unique `(userId, day)`, `day` as `DATE`), `NotebookNoteTrade` (PK `(noteId, ticket)`, index on `ticket`, cascade from note and trade), `NotebookScreenshot` (unique `fileName`, index on `noteId`, cascade from note); back-relations `User.notebookNotes` and `Trade.notebookLinks`.
- Migration `20261127180000_notebook` written from `prisma migrate diff` against the previous schema; re-running the diff gives the same SQL (`diff` empty).
- `prisma validate` ✅ · `prisma generate` ✅ · `npm run build` ✅.
- Checked `services/trades.ts`: trades are insert-only (`createMany` + `skipDuplicates`), so the cascade from `trades` never removes links in normal operation.
