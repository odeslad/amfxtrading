# 065 — Libreta diaria · Verificación

| Tarea | Mecanismo | Resultado | Est | Real |
|---|---|---|---|---|
| 1 | prisma validate + generate + build + diff del esquema | ✅ | 0.5 SP | 0.25 SP |
| 2 | vitest + lint/typecheck/test/build | ✅ | 2.5 SP | 1 SP |

## Tarea 1 — [db] tablas de la libreta
- `NotebookNote` (único `(userId, day)`, `day` como `DATE`), `NotebookNoteTrade` (PK `(noteId, ticket)`, índice en `ticket`, cascade desde la nota y la operación), `NotebookScreenshot` (`fileName` único, índice en `noteId`, cascade desde la nota); relaciones inversas `User.notebookNotes` y `Trade.notebookLinks`.
- Migración `20261127180000_notebook` escrita desde `prisma migrate diff` contra el esquema anterior; repetir el diff da el mismo SQL (`diff` vacío).
- `prisma validate` ✅ · `prisma generate` ✅ · `npm run build` ✅.
- Revisado `services/trades.ts`: las operaciones solo se insertan (`createMany` + `skipDuplicates`), así que el cascade desde `trades` nunca borra enlaces en el uso normal.

## Tarea 2 — [backend] rutas de notas
- `services/notebook.ts` (validación y consultas) y `routes/notebook.ts` montado en `/notebook` bajo `requireAuth`: `GET /notes?from&to` (≤ 62 días), `GET` / `PUT /notes/:day` (el PUT responde 204 cuando la nota se borra por quedar vacía), `GET /trades?day` o `?from&to&q` (≤ 31 días, ≤ 200 filas).
- `services/notebook.test.ts`, 12 tests ✅: validación de día y rango (fechas imposibles, invertido, por encima del límite), límites de texto y tickets, ticket desconocido → 400 antes de escribir nada, upsert por usuario y día con enlaces sustituidos, borrado automático al quedar vacía, nota vacía con capturas conservada, toda lectura filtrada por usuario, resultado = profit + swap + commission.
- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm test` ✅ (33 archivos, 265 tests) · `npm run build` ✅.
