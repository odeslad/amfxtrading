# 110 — Backtest saved sessions · Design

## Approach

A saved session is one row per user holding the whole session as JSON, plus a few columns for the list. The frontend already keeps the session as plain data (spec 109: the book with its undo log, the setup, the drawings), so saving is sending that data and reopening is loading it back. The backend stores it and validates only what it needs for the list and for safety; it does not run the position rules.

### What is saved

| Part | Content |
|---|---|
| Place | `broker`, `symbol`, `instant` |
| Setup | step, timeframe of each chart, whether the second chart is open, spread of the pair |
| Book | open positions, pending orders, closed trades, ties and the undo log (spec 109) |
| Drawings | the session's drawings by pair and timeframe |

The undo log goes with it, so going back after reopening works as before (AC 10). Each log entry holds the state before a change, so the log grows with the session: the saved log keeps the most recent 300 entries. Going back beyond them moves the replay but undoes nothing more, as after a change of date today.

### Saving

- **Save** (first time): `POST` with a name and the data; the page keeps the id returned and from then on it is a saved session.
- **Autosave**: with a saved session open, any change of the data is sent 1.5 s after the last change (`PUT`, the whole session). A save in flight is not overlapped: the next one waits for it.
- **Status** in the notebook: saved (with the time), saving, failed. A failure is retried with the next change or with Retry; the page keeps working from memory (AC 4).
- **Leaving** with a save waiting: the page sends it at once when the tab is hidden or closed.
- **Two devices** on the same session: the last save wins. Accepted; the list shows when it was saved.

### Reopening

Opening a session loads its data, sets broker, pair and charts, starts the replay at its instant and hands the book and the drawings to the page. The charts remount as on a new date. If the broker or the pair is not in the user's visible list, the row is shown disabled with the reason (AC 12).

### New session, Reset and changes of date

- **New session**: forgets the saved id and empties the page; the saved row is not touched (AC 14).
- **Another date, Random, broker or pair** on a saved session: the same row follows, with its closed trades (AC 15). Its name does not change.
- **Reset**: empties the book; autosave stores it empty (AC 16).

## Data flow

```
BacktestPage (book, setup, drawings)
   │  Save / autosave (debounced)            Open
   ▼                                           ▲
POST /backtest-sessions · PUT /backtest-sessions/:id · GET /backtest-sessions/:id
   ▼                                           ▲
backtest_sessions (one row per session, data as JSON)
```

No WebSocket message and no EA involvement. The EA ↔ backend contract does not change.

## Changes by layer

### db

New model `BacktestSession` → table `backtest_sessions`:

| Column | Type | Notes |
|---|---|---|
| `id` | serial | |
| `userId` | int | FK to `users` |
| `name` | text | unique per user |
| `broker`, `symbol` | text | for the list |
| `instant` | int | seconds, as candle times |
| `closedCount` | int | for the list |
| `totalR` | double | for the list |
| `data` | jsonb | setup, book and drawings |
| `createdAt`, `updatedAt` | timestamp | list ordered by `updatedAt` desc |

Migration written by hand, as the others. Index on `userId`.

### backend

New router `routes/backtest-sessions.ts` (+ test), behind `requireAuth`, every query filtered by the user:

| Route | Does |
|---|---|
| `GET /backtest-sessions` | The list without `data` |
| `GET /backtest-sessions/:id` | One session with `data` |
| `POST /backtest-sessions` | Create: `name` + session; 409 if the name exists |
| `PUT /backtest-sessions/:id` | Replace the session (autosave) |
| `PATCH /backtest-sessions/:id` | Rename; 409 if the name exists |
| `DELETE /backtest-sessions/:id` | Delete |

- Validation: name 1–60 characters; `broker` known; `symbol`, `instant` well formed; `data` an object with the book's lists as arrays. `closedCount` and `totalR` are computed by the backend from the closed trades in `data`.
- Limits: 100 sessions per user; a body of at most 2 MB on this router: the global JSON parser of `app.ts` (100 kB) leaves this path to the router's own parser, and every other route keeps its limit. Over the limit: 413 with a clear message.
- `docs/architecture.md`: the new router and model.

### frontend

New in `features/backtest/`:

| File | Purpose |
|---|---|
| `backtestSessions.ts` + test | Shape of the saved data, building it from the page and reading it back; log trimmed to 300 |
| `useBacktestSession.ts` | The saved id and name, save, autosave with its status, open, new |
| `BacktestSessionsPanel.tsx` + css | The list: open, rename, delete, empty state, New session |
| `BacktestSaveDialog.tsx` | The name, for Save and for Rename |

Touched:

| File | Change |
|---|---|
| `BacktestNotebook.tsx` | The session strip: name, status, Save / Sessions / New / Retry |
| `BacktestPage.tsx` | Builds and applies the saved data; confirmations (unsaved work, delete) |
| `useBacktestPositions.ts` | `load(book)` to put a saved book in place |

Reused from `shared/ui`: `SidePanel`, `ConfirmDialog`, `TextInput`, `Button`, `IconButton`, `StatusDot`, `Hint`, `EmptyState`. No new dependencies.

### docs

`.claude/CLAUDE.md`: the Backtest section mentions saved sessions; the router count and the model list gain the new ones.

## Mockup

https://claude.ai/artifact/TExcSHwnxgDRA1TAs9KgNn

| Artboard | Shows |
|---|---|
| 1 · Session not saved — Save offered | The session strip in the notebook with Save and Sessions |
| 2 · Save — name of the session | The name dialog with the proposed name |
| 3 · Saved session — saves itself | Name, "All changes saved" and Sessions / New |
| 4 · A save failed | The failure and Retry |
| 5 · Sessions list | The list with the open session marked and one that cannot be opened |
| 6 · Sessions list — empty | The empty state |
| 7 · Delete confirmation | The confirmation |
| 8 · Opening another session with unsaved work | The question |

Desktop only, as the section. The charts and the bar are the ones of spec 109; only the notebook panel and the dialogs are new.

## Risks

- **Size of the data**: the undo log repeats the state. Trimmed to 300 entries and capped at 2 MB; a long session with many drawings stays far below.
- **Format changes later**: `data` carries a version number; a session saved with an older version that cannot be read is shown as not openable instead of breaking the page.
- **Autosave traffic**: one request per pause while stepping with open positions. Small bodies, one at a time.
- **Last write wins** between two devices.
- **Candles change**: a session reopened after a candle sync may show slightly different candles; positions already resolved keep their result.

## Alternatives considered

| Alternative | Why not |
|---|---|
| Tables for positions, trades and drawings | Many tables and routes for data that is only ever read and written whole |
| Save only on a button | Work since the last save is lost; the operator has to remember |
| Save without the undo log | Reopening would not let the operator go back and repeat a stretch (AC 10) |
| Keep sessions in `localStorage` | Not shared between devices and lost with the browser data |
