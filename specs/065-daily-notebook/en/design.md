# 065 — Daily notebook · Design

## Approach
A new **Notebook** section (`/notebook`, its own entry in the main menu, not inside Journal). One note per user and day, stored in three new tables. Screenshots are files on the server disk, outside the repo, uploaded with `multer` and served only through an authenticated route. No WebSocket: the notebook belongs to one user and changes only from the screen that edits it.

Layers: db → backend → frontend. Nothing touches the EA or the bridge; the EA ↔ backend contract does not change.

## Data model (db)
Hand-written migration `backend/prisma/migrations/<ts>_notebook/`:

| Table | Columns | Notes |
|---|---|---|
| `notebook_notes` | `id` · `userId` → users · `day` DATE · `text` TEXT · `createdAt` · `updatedAt` | `@@unique([userId, day])` = one note per day |
| `notebook_note_trades` | `noteId` → notes (cascade) · `ticket` → trades (cascade) · `createdAt` | PK `(noteId, ticket)` |
| `notebook_screenshots` | `id` · `noteId` → notes (cascade) · `fileName` (random UUID + extension) · `originalName` · `mimeType` · `sizeBytes` · `createdAt` | `@@index([noteId])` |

- `day` is the calendar day the user picks in the browser (local date, `YYYY-MM-DD`), not a timestamp, so it never shifts with time zones.
- Only **closed trades** can be linked: open positions are not stored (they live in memory, `store/positions`). A trade is "of a day" when its `openTime` or its `closeTime` falls on that date as stored (broker time, see the candle/trade time convention).

## Backend
New router `routes/notebook.ts` under `requireAuth`, every query filtered by `req.userId`:

| Method | Route | Does |
|---|---|---|
| GET | `/notebook/notes?from=YYYY-MM-DD&to=YYYY-MM-DD` | Summaries for the calendar range (max 62 days): `day`, `preview` (first 200 chars), `tradeCount`, `screenshotCount` |
| GET | `/notebook/notes/:day` | The full note: text, linked trades (broker, symbol, type, lots, open/close time, profit + swap + commission), screenshots metadata; 404 when there is none |
| PUT | `/notebook/notes/:day` | `{ text, tickets[] }` upsert (text ≤ 20 000 chars, ≤ 50 tickets, unknown tickets → 400). If text is blank, no tickets and no screenshots → the note is deleted (AC 9) |
| GET | `/notebook/trades?day=` or `?from=&to=&q=` | Trades to link: those of the day, or of a range (max 31 days) filtered by broker/symbol text; max 200 rows |
| POST | `/notebook/notes/:day/screenshots` | `multipart/form-data`, field `file`; creates the note if missing; returns the screenshot metadata |
| GET | `/notebook/screenshots/:id` | Streams the file if it belongs to the user (`Cache-Control: private, max-age=31536000, immutable`; the name is never reused) |
| DELETE | `/notebook/screenshots/:id` | Deletes the row, then the file; deletes the note if it is left empty |

Screenshots (`services/notebook-files.ts`):
- Folder from a new env var `NOTEBOOK_DIR` (documented in `.env.example`). On the VPS it points **outside the repo** (e.g. `C:\amfx-data\notebook`), because the deploy runs `git pull` / `git clean` on the repo folder. Locally it defaults to `backend/data/notebook`, added to `.gitignore`. The folder is created at startup.
- `multer` with disk storage into a temp file inside that folder, `limits.fileSize` = 10 MB, one file per request. The type is checked by **content** (PNG / JPEG / WebP magic bytes), not by the name or the header the browser sends; anything else → 400 and the temp file is removed. Too large → 413 with a clear message (AC 8).
- The file is renamed to `<uuid>.<ext>` only after its row is written; if the insert fails, the file is removed. Deleting a note removes its files after the transaction (AC 10). A file that fails to delete is logged, not fatal.
- Files are never served by nginx or `express.static`: only through the authenticated route (AC 12).

Tests (vitest, like `split-layouts.test.ts`): parameter validation, one-note-per-day upsert, auto-delete when empty, type and size rejection, ownership on read and delete.

## Frontend
New feature `features/notebook/`:

| File | Role |
|---|---|
| `NotebookPage.tsx` | Toolbar (Month / Week / Day, prev / next, Today) and the current view; view and date in the URL (`?view=month&date=2026-11-27`) so F5 and back keep them |
| `MonthView.tsx` · `WeekView.tsx` | Calendar of summaries; weeks start on Monday; a click opens the Day view |
| `DayNote.tsx` | Text with autosave (`useAutosave`, the shared saving/saved state), linked trades table (cards on mobile), screenshots |
| `LinkTradesPanel.tsx` | `SidePanel` (wide): This day / Other dates, filter, checkboxes, Save |
| `ScreenshotViewer.tsx` | Full-size viewer with previous / next and delete (with `ConfirmDialog`) |
| `lib/useNotebook.ts` | Fetching and saving notes, summaries, trades and uploads |

- Route `/notebook` in `app/Router.tsx`; menu item **Notebook** with a new `IconNotebook` in `AppLayout.tsx` (desktop menu and mobile bottom bar).
- Built with `shared/ui` (`Segmented`, `Button`, `IconButton`, `SidePanel`, `Table`, `Checkbox`, `ConfirmDialog`, `EmptyState`, `Hint`, `Loading`, `Toaster`). Three new shared pieces, each added to `/dev/ui`: **`CalendarGrid`** (7-column month or week grid with a cell slot), **`TextArea`** (multi-line field in the input style) and **`ImageDrop`** (choose, drop or paste an image, with progress and error).
- Upload with `fetch` + `FormData` (no new library); paste is listened to on the Day view only.
- Mobile: month as a compact grid with a dot per noted day and the month's notes as a list below; day stacked (text, trade cards, 3-column screenshots); 44 px touch targets.

## Mockup
Approved on 2026-11-27: https://claude.ai/artifact/JgoCGbiy2sWqPLR3LmUEut
- `Main` — month, desktop, with notes (preview, linked trades and screenshots count, today marked).
- `Week` — week view.
- `MonthEmpty` — month with no notes.
- `Day` — day with a note: text and saved state, linked trades table, screenshots and drop zone.
- `DayEmpty` — day without a note.
- `LinkTrades` — side panel to link trades (This day / Other dates, filter, checkboxes).
- `Viewer` — full-size screenshot with previous / next and delete.
- `MobileMonth` · `MobileDay` — the same on mobile.

## New dependency
- `multer` (2.x) + `@types/multer` (dev) in `backend`. The standard Express middleware for `multipart/form-data`; a hand-written multipart parser is error-prone, and base64 in JSON inflates images by a third and keeps them whole in memory. Approved by the user ("the most optimal").

## Alternatives considered
- **Images inside PostgreSQL (`bytea`)**: backups would include them and there is no folder to look after, but the database grows quickly and every read goes through it. Rejected.
- **Several notes per day / rich text**: out of scope (requirements).

## Risks
- **Backups**: the screenshots folder is not in the database backup. Out of scope; noted so the folder is included if a backup is set up.
- **Disk**: 10 MB per image with no total cap. Settings › Server already shows the disk; a cap can come later if needed.
- **Deploy**: `NOTEBOOK_DIR` must be set in the VPS `.env` before the backend deploy, or screenshots would go inside the repo folder.
- **Trades rewritten by the watcher** keep their ticket, so links survive; a trade removed from the history removes its link (cascade).
