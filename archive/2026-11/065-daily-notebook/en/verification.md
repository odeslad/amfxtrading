# 065 — Daily notebook · Verification

| Task | Mechanism | Outcome | Est | Actual |
|---|---|---|---|---|
| 1 | prisma validate + generate + build + schema diff | ✅ | 0.5 SP | 0.25 SP |
| 2 | vitest + lint/typecheck/test/build | ✅ | 2.5 SP | 1 SP |
| 3 | vitest + lint/typecheck/test/build | ✅ | 2.5 SP | 1.25 SP |
| 4 | manual read, the two documents agree | ✅ | 0.25 SP | 0.25 SP |
| 5 | eslint + build (screens checked in task 9) | ✅ | 2 SP | 0.75 SP |
| 6 | eslint + build; code compared with the mockup | ✅ (screens ✅ task 9) | 2.5 SP | 1 SP |
| 7 | eslint + build; code compared with the mockup | ✅ (screens ✅ task 9) | 3 SP | 1 SP |
| 8 | eslint + build; code compared with the mockup | ✅ (screens ✅ task 9) | 1.5 SP | 0.5 SP |
| 9 | manual, user validation in production | ✅ | 1 SP | 1 SP |
| 10 | manual | ✅ | 0.25 SP | 0.25 SP |

## Task 1 — [db] notebook tables
- `NotebookNote` (unique `(userId, day)`, `day` as `DATE`), `NotebookNoteTrade` (PK `(noteId, ticket)`, index on `ticket`, cascade from note and trade), `NotebookScreenshot` (unique `fileName`, index on `noteId`, cascade from note); back-relations `User.notebookNotes` and `Trade.notebookLinks`.
- Migration `20261127180000_notebook` written from `prisma migrate diff` against the previous schema; re-running the diff gives the same SQL (`diff` empty).
- `prisma validate` ✅ · `prisma generate` ✅ · `npm run build` ✅.
- Checked `services/trades.ts`: trades are insert-only (`createMany` + `skipDuplicates`), so the cascade from `trades` never removes links in normal operation.

## Task 2 — [backend] notes routes
- `services/notebook.ts` (validation and queries) and `routes/notebook.ts` mounted at `/notebook` under `requireAuth`: `GET /notes?from&to` (≤ 62 days), `GET` / `PUT /notes/:day` (PUT answers 204 when the note is deleted for being empty), `GET /trades?day` or `?from&to&q` (≤ 31 days, ≤ 200 rows).
- `services/notebook.test.ts`, 12 tests ✅: day and range validation (impossible dates, reversed, over the limit), text and ticket limits, unknown ticket → 400 before any write, upsert keyed by user and day with links replaced, auto-delete when empty, empty note with screenshots kept, every read filtered by the user, result = profit + swap + commission.
- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm test` ✅ (33 files, 265 tests) · `npm run build` ✅.

## Task 3 — [backend] screenshots
- `multer@^2.5.0` + `@types/multer@^2.3.0` added (the `npm audit` findings are older, in express / body-parser / qs, not in multer).
- `config.notebookDir` from `NOTEBOOK_DIR` (default `backend/data/notebook`, `data/` git-ignored), documented in `.env.example`; `prepareNotebookDir()` at startup creates `<dir>/tmp` and empties leftovers.
- `services/notebook-files.ts`: multer to `tmp/` (10 MB, one file, no fields), type by magic bytes (PNG / JPEG / WebP), row first then rename to `<uuid>.<ext>`, temp removed on every failure; ownership through `note.userId`; delete removes the row, the note when left empty, then the file.
- Routes: `POST /notebook/notes/:day/screenshots` (201), `GET /notebook/screenshots/:id` (`Cache-Control: private, max-age=31536000, immutable`), `DELETE /notebook/screenshots/:id` (204).
- `services/notebook-files.test.ts`, 11 tests ✅: the three formats recognised and a PDF rejected; the stored file has its final name and content, no temp left; a rejected or failed upload leaves no temp and writes nothing; another user's screenshot → 404 and nothing deleted; delete removes row, file and empty note, and keeps a note with text; over real HTTP: 1 KB accepted, 10 MB + 1 byte → 413 with the message and no temp left, wrong field → 400.
- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm test` ✅ (34 files, 276 tests) · `npm run build` ✅. One full run had a timing failure in `bridge/pipe-reader.test.ts` (real named pipe, unrelated); it passed alone and in the next full run.

## Task 4 — [docs] CLAUDE.md and architecture.md
- `backend/docs/architecture.md`: `NOTEBOOK_DIR` in the environment table, `/notebook` row in the HTTP API, a Daily notebook section, the three tables in Database.
- `.claude/CLAUDE.md`: Libreta diaria section, 23 routers with `/notebook`, the three models, `NOTEBOOK_DIR`.
- Read side by side: limits (20 000 characters, 50 trades, 62 / 31 days, 10 MB), formats and the empty-note rule match the code and each other.

## Task 5 — [frontend] shared pieces
- `CalendarGrid` (month, week and compact variants; today, filled, selected, outside-month days; cells from `monthCells` / `weekCells`, Monday first), `TextArea` (input style, focus orange, invalid), `ImageDrop` (choose or drop one PNG / JPEG / WebP, progress, error, compact "Add"), `IconUpload`.
- `/dev/ui` section "CalendarGrid · TextArea · ImageDrop" with every state.
- `npx eslint src/shared/ui src/dev` ✅ · `npm run build` ✅ · `/dev/ui` opened for the user, with no explicit review of each piece.

## Task 6 — [frontend] notebook page, month and week
- `lib/useNotebook.ts` (summaries, note, save, trades, screenshot URL, delete, upload with progress over `XMLHttpRequest`, the only browser API that reports upload progress; no new library), route `/notebook`, **Notebook** entry with `IconNotebook` in the sidebar and the bottom bar.
- `NotebookPage`: Month / Week / Day, previous / next, Today, `?view&date` in the URL; `MonthView` (preview, trade and screenshot counts, empty overlay; on mobile compact month + list of the month's notes), `WeekView` (seven cards, weekday inside, today outlined orange). `CalendarGrid` week and compact variants adjusted to the mockup.
- `npx eslint` ✅ · `npm run build` ✅. The production database has no notebook tables until the backend deploy, so only the code was compared with `Main`, `Week`, `MonthEmpty`, `MobileMonth`; the screens were reviewed in task 9.

## Task 7 — [frontend] day note
- `DayNote`: text with `useAutosave` (saving / saved HH:MM / nothing written yet / error with Retry, flush on blur, 20 000 characters), linked trades (`Table`, cards on mobile, remove saved by the same autosave), screenshots (thumbnails, 3 columns on mobile; choose, drop or paste; type and 10 MB checked before upload; progress and error in `ImageDrop`).
- `ScreenshotViewer`: full screen, previous / next (also arrow keys), Escape, delete with `ConfirmDialog`.
- `npx eslint` ✅ · `npm run build` ✅. Review with data in task 9 (no notebook tables in production before the backend deploy).

## Task 8 — [frontend] link trades panel
- `LinkTradesPanel` (wide `SidePanel`): This day / Other dates (from–to, default the week before), filter by broker or symbol with count, checkboxes with the linked ones preselected, `Save · N linked` (blocked over 50); saving replaces the linked trades and the day note autosaves them. **Link trades** button in `DayNote` (44 px **Link** on mobile).
- `npx eslint` ✅ · `npm run build` ✅. Review with data in task 9.

## Task 9 — production validation
- Backend deployed first (`cd59fc2`), then the frontend (`41efd9b`). `C:amfx-data
otebook` created and `NOTEBOOK_DIR` set; `/notebook/notes` answers 401 without a session; migrations up to date.
- User feedback applied in `7535366`: month, week and day fill the screen (week as stacked rows on mobile), `SidePanel` header and footer always visible, trade dates, warning at 200 trades, clearer note counts.
- User validation on 2026-11-29: "all ok" ✅. The checks were listed to the user; they were confirmed as a whole, not one by one.

## Task 10 — close
- `npm run build` backend ✅ (276 tests ✅) and frontend ✅ before closing.
- Deviations: upload with `XMLHttpRequest` instead of `fetch` (progress); week as a `CalendarGrid` variant; full-height views and the mobile week in rows were not in the mockup (requested during validation); the 200-trade limit cuts the latest of the range, with a warning.
- Follow-up: rich text editor (Tiptap), spec 066.
- Total: 7.25 SP actual vs 16 SP estimated.
- Calibration: about half the estimate; the review on real screens came only at the end and found five visual changes.
