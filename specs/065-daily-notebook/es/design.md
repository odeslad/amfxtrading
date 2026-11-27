# 065 — Libreta diaria · Diseño

## Enfoque
Una sección nueva **Notebook** (`/notebook`, entrada propia en el menú principal, no dentro del Diario). Una nota por usuario y día, guardada en tres tablas nuevas. Las capturas son archivos en el disco del servidor, fuera del repo, subidas con `multer` y servidas solo por una ruta con auth. Sin WebSocket: la libreta es de un usuario y solo cambia desde la pantalla que la edita.

Capas: db → backend → frontend. No toca el EA ni el bridge; el contrato EA ↔ backend no cambia.

## Modelo de datos (db)
Migración escrita a mano `backend/prisma/migrations/<ts>_notebook/`:

| Tabla | Columnas | Notas |
|---|---|---|
| `notebook_notes` | `id` · `userId` → users · `day` DATE · `text` TEXT · `createdAt` · `updatedAt` | `@@unique([userId, day])` = una nota por día |
| `notebook_note_trades` | `noteId` → notes (cascade) · `ticket` → trades (cascade) · `createdAt` | PK `(noteId, ticket)` |
| `notebook_screenshots` | `id` · `noteId` → notes (cascade) · `fileName` (UUID aleatorio + extensión) · `originalName` · `mimeType` · `sizeBytes` · `createdAt` | `@@index([noteId])` |

- `day` es el día de calendario que el usuario elige en el navegador (fecha local, `YYYY-MM-DD`), no un instante, así que nunca se desplaza por zonas horarias.
- Solo se pueden enlazar **operaciones cerradas**: las posiciones abiertas no se guardan (viven en memoria, `store/positions`). Una operación es "de un día" cuando su `openTime` o su `closeTime` cae en esa fecha tal como está guardada (hora del broker, ver la convención de horas de velas y operaciones).

## Backend
Router nuevo `routes/notebook.ts` bajo `requireAuth`, toda consulta filtrada por `req.userId`:

| Método | Ruta | Hace |
|---|---|---|
| GET | `/notebook/notes?from=YYYY-MM-DD&to=YYYY-MM-DD` | Resúmenes del rango del calendario (máx. 62 días): `day`, `preview` (200 primeros caracteres), `tradeCount`, `screenshotCount` |
| GET | `/notebook/notes/:day` | La nota completa: texto, operaciones enlazadas (broker, símbolo, tipo, lotes, apertura/cierre, profit + swap + commission), metadatos de capturas; 404 si no hay |
| PUT | `/notebook/notes/:day` | Upsert `{ text, tickets[] }` (texto ≤ 20 000 caracteres, ≤ 50 tickets, tickets desconocidos → 400). Si el texto está vacío, sin tickets y sin capturas → la nota se borra (CA 9) |
| GET | `/notebook/trades?day=` o `?from=&to=&q=` | Operaciones para enlazar: las del día, o las de un rango (máx. 31 días) filtradas por texto de broker/símbolo; máx. 200 filas |
| POST | `/notebook/notes/:day/screenshots` | `multipart/form-data`, campo `file`; crea la nota si no existe; devuelve los metadatos de la captura |
| GET | `/notebook/screenshots/:id` | Envía el archivo si es del usuario (`Cache-Control: private, max-age=31536000, immutable`; el nombre nunca se reutiliza) |
| DELETE | `/notebook/screenshots/:id` | Borra la fila y luego el archivo; borra la nota si se queda vacía |

Capturas (`services/notebook-files.ts`):
- Carpeta desde una variable nueva `NOTEBOOK_DIR` (documentada en `.env.example`). En el VPS apunta **fuera del repo** (p. ej. `C:\amfx-data\notebook`), porque el deploy hace `git pull` / `git clean` en la carpeta del repo. En local, por defecto `backend/data/notebook`, añadida a `.gitignore`. La carpeta se crea al arrancar.
- `multer` con almacenamiento en disco a un archivo temporal dentro de esa carpeta, `limits.fileSize` = 10 MB, un archivo por petición. El tipo se comprueba por **contenido** (bytes mágicos de PNG / JPEG / WebP), no por el nombre ni la cabecera que manda el navegador; cualquier otro → 400 y se borra el temporal. Demasiado grande → 413 con un mensaje claro (CA 8).
- El archivo se renombra a `<uuid>.<ext>` solo tras escribir su fila; si el insert falla, se borra el archivo. Al borrar una nota se borran sus archivos después de la transacción (CA 10). Un archivo que no se puede borrar se registra en el log, sin romper nada.
- Los archivos nunca los sirve nginx ni `express.static`: solo la ruta con auth (CA 12).

Tests (vitest, como `split-layouts.test.ts`): validación de parámetros, upsert de una nota por día, borrado automático al quedar vacía, rechazo por tipo y tamaño, propiedad al leer y al borrar.

## Frontend
Feature nueva `features/notebook/`:

| Archivo | Papel |
|---|---|
| `NotebookPage.tsx` | Barra (Month / Week / Day, anterior / siguiente, Today) y la vista actual; vista y fecha en la URL (`?view=month&date=2026-11-27`) para que F5 y atrás las conserven |
| `MonthView.tsx` · `WeekView.tsx` | Calendario de resúmenes; semanas de lunes a domingo; un clic abre la vista Day |
| `DayNote.tsx` | Texto con guardado automático (`useAutosave`, el mismo estado guardando/guardado), tabla de operaciones enlazadas (tarjetas en móvil), capturas |
| `LinkTradesPanel.tsx` | `SidePanel` (ancho): This day / Other dates, filtro, casillas, Save |
| `ScreenshotViewer.tsx` | Visor a tamaño completo con anterior / siguiente y borrar (con `ConfirmDialog`) |
| `lib/useNotebook.ts` | Carga y guardado de notas, resúmenes, operaciones y subidas |

- Ruta `/notebook` en `app/Router.tsx`; entrada de menú **Notebook** con un `IconNotebook` nuevo en `AppLayout.tsx` (menú de escritorio y barra inferior de móvil).
- Hecha con `shared/ui` (`Segmented`, `Button`, `IconButton`, `SidePanel`, `Table`, `Checkbox`, `ConfirmDialog`, `EmptyState`, `Hint`, `Loading`, `Toaster`). Tres piezas compartidas nuevas, cada una añadida a `/dev/ui`: **`CalendarGrid`** (rejilla de 7 columnas de mes o semana con hueco por celda), **`TextArea`** (campo multilínea con el estilo de los inputs) e **`ImageDrop`** (elegir, soltar o pegar una imagen, con progreso y error).
- Subida con `fetch` + `FormData` (sin librería nueva); pegar solo se escucha en la vista Day.
- Móvil: mes como rejilla compacta con un punto por día con nota y las notas del mes en lista debajo; día apilado (texto, tarjetas de operaciones, capturas en 3 columnas); objetivos táctiles de 44 px.

## Maqueta
Aprobada el 2026-11-27: https://claude.ai/artifact/JgoCGbiy2sWqPLR3LmUEut
- `Main` — mes, escritorio, con notas (avance, número de operaciones enlazadas y capturas, hoy marcado).
- `Week` — vista semana.
- `MonthEmpty` — mes sin notas.
- `Day` — día con nota: texto y estado de guardado, tabla de operaciones enlazadas, capturas y zona para soltar.
- `DayEmpty` — día sin nota.
- `LinkTrades` — panel lateral para enlazar operaciones (This day / Other dates, filtro, casillas).
- `Viewer` — captura a tamaño completo con anterior / siguiente y borrar.
- `MobileMonth` · `MobileDay` — lo mismo en móvil.

## Dependencia nueva
- `multer` (2.x) + `@types/multer` (dev) en `backend`. Es el middleware estándar de Express para `multipart/form-data`; un parser multipart escrito a mano es propenso a errores, y base64 en JSON engorda las imágenes un tercio y las mantiene enteras en memoria. Aprobada por el usuario ("lo más óptimo").

## Alternativas consideradas
- **Imágenes dentro de PostgreSQL (`bytea`)**: las copias de seguridad las incluirían y no habría carpeta que cuidar, pero la BD crece rápido y cada lectura pasa por ella. Descartada.
- **Varias notas por día / texto con formato**: fuera de alcance (requisitos).

## Riesgos
- **Copias de seguridad**: la carpeta de capturas no está en la copia de la BD. Fuera de alcance; se anota para incluir la carpeta si se monta una copia.
- **Disco**: 10 MB por imagen sin tope total. Settings › Server ya muestra el disco; un tope puede venir después si hace falta.
- **Deploy**: `NOTEBOOK_DIR` debe estar en el `.env` del VPS antes del deploy del backend, o las capturas irían dentro de la carpeta del repo.
- **Operaciones reescritas por el watcher** conservan su ticket, así que los enlaces sobreviven; una operación que desaparece del historial borra su enlace (cascade).
