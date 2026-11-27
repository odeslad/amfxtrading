# 065 — Libreta diaria · Verificación

| Tarea | Mecanismo | Resultado | Est | Real |
|---|---|---|---|---|
| 1 | prisma validate + generate + build + diff del esquema | ✅ | 0.5 SP | 0.25 SP |

## Tarea 1 — [db] tablas de la libreta
- `NotebookNote` (único `(userId, day)`, `day` como `DATE`), `NotebookNoteTrade` (PK `(noteId, ticket)`, índice en `ticket`, cascade desde la nota y la operación), `NotebookScreenshot` (`fileName` único, índice en `noteId`, cascade desde la nota); relaciones inversas `User.notebookNotes` y `Trade.notebookLinks`.
- Migración `20261127180000_notebook` escrita desde `prisma migrate diff` contra el esquema anterior; repetir el diff da el mismo SQL (`diff` vacío).
- `prisma validate` ✅ · `prisma generate` ✅ · `npm run build` ✅.
- Revisado `services/trades.ts`: las operaciones solo se insertan (`createMany` + `skipDuplicates`), así que el cascade desde `trades` nunca borra enlaces en el uso normal.
