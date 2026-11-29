# 065 — Libreta diaria · Verificación

| Tarea | Mecanismo | Resultado | Est | Real |
|---|---|---|---|---|
| 1 | prisma validate + generate + build + diff del esquema | ✅ | 0.5 SP | 0.25 SP |
| 2 | vitest + lint/typecheck/test/build | ✅ | 2.5 SP | 1 SP |
| 3 | vitest + lint/typecheck/test/build | ✅ | 2.5 SP | 1.25 SP |
| 4 | lectura manual, los dos documentos coinciden | ✅ | 0.25 SP | 0.25 SP |
| 5 | eslint + build (pantallas comprobadas en la tarea 9) | ✅ | 2 SP | 0.75 SP |
| 6 | eslint + build; código comparado con la maqueta | ✅ (pantallas ✅ tarea 9) | 2.5 SP | 1 SP |
| 7 | eslint + build; código comparado con la maqueta | ✅ (pantallas ✅ tarea 9) | 3 SP | 1 SP |
| 8 | eslint + build; código comparado con la maqueta | ✅ (pantallas ✅ tarea 9) | 1.5 SP | 0.5 SP |
| 9 | manual, validación del usuario en producción | ✅ | 1 SP | 1 SP |
| 10 | manual | ✅ | 0.25 SP | 0.25 SP |

## Tarea 1 — [db] tablas de la libreta
- `NotebookNote` (único `(userId, day)`, `day` como `DATE`), `NotebookNoteTrade` (PK `(noteId, ticket)`, índice en `ticket`, cascade desde la nota y la operación), `NotebookScreenshot` (`fileName` único, índice en `noteId`, cascade desde la nota); relaciones inversas `User.notebookNotes` y `Trade.notebookLinks`.
- Migración `20261127180000_notebook` escrita desde `prisma migrate diff` contra el esquema anterior; repetir el diff da el mismo SQL (`diff` vacío).
- `prisma validate` ✅ · `prisma generate` ✅ · `npm run build` ✅.
- Revisado `services/trades.ts`: las operaciones solo se insertan (`createMany` + `skipDuplicates`), así que el cascade desde `trades` nunca borra enlaces en el uso normal.

## Tarea 2 — [backend] rutas de notas
- `services/notebook.ts` (validación y consultas) y `routes/notebook.ts` montado en `/notebook` bajo `requireAuth`: `GET /notes?from&to` (≤ 62 días), `GET` / `PUT /notes/:day` (el PUT responde 204 cuando la nota se borra por quedar vacía), `GET /trades?day` o `?from&to&q` (≤ 31 días, ≤ 200 filas).
- `services/notebook.test.ts`, 12 tests ✅: validación de día y rango (fechas imposibles, invertido, por encima del límite), límites de texto y tickets, ticket desconocido → 400 antes de escribir nada, upsert por usuario y día con enlaces sustituidos, borrado automático al quedar vacía, nota vacía con capturas conservada, toda lectura filtrada por usuario, resultado = profit + swap + commission.
- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm test` ✅ (33 archivos, 265 tests) · `npm run build` ✅.

## Tarea 3 — [backend] capturas
- Añadidos `multer@^2.5.0` + `@types/multer@^2.3.0` (los avisos de `npm audit` son anteriores, en express / body-parser / qs, no en multer).
- `config.notebookDir` desde `NOTEBOOK_DIR` (por defecto `backend/data/notebook`, `data/` en git-ignore), documentada en `.env.example`; `prepareNotebookDir()` al arrancar crea `<dir>/tmp` y vacía restos.
- `services/notebook-files.ts`: multer a `tmp/` (10 MB, un archivo, sin campos), tipo por bytes mágicos (PNG / JPEG / WebP), primero la fila y luego el renombrado a `<uuid>.<ext>`, el temporal se borra en cualquier fallo; propiedad mediante `note.userId`; borrar quita la fila, la nota si queda vacía y después el archivo.
- Rutas: `POST /notebook/notes/:day/screenshots` (201), `GET /notebook/screenshots/:id` (`Cache-Control: private, max-age=31536000, immutable`), `DELETE /notebook/screenshots/:id` (204).
- `services/notebook-files.test.ts`, 11 tests ✅: los tres formatos reconocidos y un PDF rechazado; el archivo guardado tiene su nombre final y su contenido, sin temporal; una subida rechazada o fallida no deja temporal ni escribe nada; la captura de otro usuario → 404 y nada borrado; borrar quita fila, archivo y nota vacía, y conserva una nota con texto; por HTTP real: 1 KB aceptado, 10 MB + 1 byte → 413 con el mensaje y sin temporal, campo incorrecto → 400.
- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm test` ✅ (34 archivos, 276 tests) · `npm run build` ✅. Una pasada completa tuvo un fallo de tiempos en `bridge/pipe-reader.test.ts` (named pipe real, sin relación); pasó solo y en la siguiente pasada completa.

## Tarea 4 — [docs] CLAUDE.md y architecture.md
- `backend/docs/architecture.md`: `NOTEBOOK_DIR` en la tabla de entorno, fila `/notebook` en la API HTTP, sección Daily notebook y las tres tablas en Database.
- `.claude/CLAUDE.md`: sección Libreta diaria, 23 routers con `/notebook`, los tres modelos y `NOTEBOOK_DIR`.
- Leídos en paralelo: límites (20 000 caracteres, 50 operaciones, 62 / 31 días, 10 MB), formatos y la regla de nota vacía coinciden con el código y entre sí.

## Tarea 5 — [frontend] piezas compartidas
- `CalendarGrid` (variantes mes, semana y compacta; hoy, con nota, seleccionado y días fuera del mes; celdas de `monthCells` / `weekCells`, lunes primero), `TextArea` (estilo de input, foco naranja, inválido), `ImageDrop` (elegir o soltar un PNG / JPEG / WebP, progreso, error, compacto "Add"), `IconUpload`.
- Sección de `/dev/ui` "CalendarGrid · TextArea · ImageDrop" con todos los estados.
- `npx eslint src/shared/ui src/dev` ✅ · `npm run build` ✅ · `/dev/ui` abierta para el usuario, sin revisión explícita de cada pieza.

## Tarea 6 — [frontend] página de la libreta, mes y semana
- `lib/useNotebook.ts` (resúmenes, nota, guardado, operaciones, URL de captura, borrado, subida con progreso mediante `XMLHttpRequest`, la única API del navegador que informa del progreso de subida; sin librerías nuevas), ruta `/notebook`, entrada **Notebook** con `IconNotebook` en el menú lateral y en la barra inferior.
- `NotebookPage`: Month / Week / Day, anterior / siguiente, Today, `?view&date` en la URL; `MonthView` (inicio del texto, número de operaciones y capturas, aviso de mes vacío; en móvil mes compacto + lista de notas del mes), `WeekView` (siete tarjetas, día de la semana dentro, hoy con borde naranja). Variantes semana y compacta de `CalendarGrid` ajustadas a la maqueta.
- `npx eslint` ✅ · `npm run build` ✅. La BD de producción no tiene las tablas hasta desplegar el backend, así que solo se comparó el código con `Main`, `Week`, `MonthEmpty`, `MobileMonth`; las pantallas se revisaron en la tarea 9.

## Tarea 7 — [frontend] nota del día
- `DayNote`: texto con `useAutosave` (guardando / guardado HH:MM / nada escrito / error con Retry, guarda al salir del campo, 20 000 caracteres), operaciones enlazadas (`Table`, tarjetas en móvil, quitar se guarda con el mismo autosave), capturas (miniaturas, 3 columnas en móvil; elegir, soltar o pegar; tipo y 10 MB comprobados antes de subir; progreso y error en `ImageDrop`).
- `ScreenshotViewer`: pantalla completa, anterior / siguiente (también con flechas), Escape, borrar con `ConfirmDialog`.
- `npx eslint` ✅ · `npm run build` ✅. Revisión con datos en la tarea 9 (sin tablas de la libreta en producción hasta desplegar el backend).

## Tarea 8 — [frontend] panel de enlazar operaciones
- `LinkTradesPanel` (`SidePanel` ancho): This day / Other dates (desde–hasta, por defecto la semana anterior), filtro por broker o par con el recuento, casillas con las enlazadas ya marcadas, `Save · N linked` (bloqueado por encima de 50); guardar sustituye las operaciones enlazadas y la nota las guarda con su autosave. Botón **Link trades** en `DayNote` (**Link** de 44 px en móvil).
- `npx eslint` ✅ · `npm run build` ✅. Revisión con datos en la tarea 9.

## Tarea 9 — validación en producción
- Backend desplegado primero (`cd59fc2`) y después el frontend (`41efd9b`). Creada `C:amfx-data
otebook` y configurada `NOTEBOOK_DIR`; `/notebook/notes` responde 401 sin sesión; migraciones al día.
- Cambios pedidos por el usuario, en `7535366`: mes, semana y día ocupan toda la pantalla (la semana en filas en móvil), cabecera y pie de `SidePanel` siempre visibles, fechas de las operaciones, aviso al llegar a 200 y recuentos de la nota más claros.
- Validación del usuario el 2026-11-29: "todo ok" ✅. Se le dio la lista de comprobaciones; la confirmó en conjunto, no una a una.

## Tarea 10 — cierre
- `npm run build` backend ✅ (276 tests ✅) y frontend ✅ antes de cerrar.
- Desviaciones: subida con `XMLHttpRequest` en vez de `fetch` (progreso); semana como variante de `CalendarGrid`; las vistas a pantalla completa y la semana en filas en móvil no estaban en la maqueta (pedidas en la validación); el límite de 200 operaciones corta las más recientes del rango, con aviso.
- Continuación: editor enriquecido (Tiptap), spec 066.
- Total: 7,25 SP reales frente a 16 SP estimados.
- Calibración: alrededor de la mitad de lo estimado; la revisión sobre pantallas reales llegó solo al final y sacó cinco cambios visuales.
