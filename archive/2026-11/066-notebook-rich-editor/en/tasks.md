# 066 — Notebook rich text editor · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend → frontend.

- [x] 1. [backend] `previewOf` in `services/notebook-preview.ts`, used by the note summaries · **Verify:** vitest (marks, escapes, entities, links, old plain notes, length) + lint/typecheck/test/build · **Est:** 0.75 SP
- [x] 2. [docs] `.claude/CLAUDE.md` and `backend/docs/architecture.md`: the note is Markdown, plain preview · **Verify:** manual read, the two documents agree · **Est:** 0.25 SP
- [x] 3. [frontend] Add the Tiptap packages, `noteMarkdown.ts` and `pastedText.ts` · **Verify:** script over the real modules (round trip, old notes, raw `<`, pasted "•" and cut lines) + eslint + build · **Est:** 1 SP
- [x] 4. [frontend] `NoteEditor` with toolbar, icons and link popover, loaded on demand in `DayNote`; image paste, autosave and limit kept · **Verify:** eslint + build (editor in its own chunk) + user review in local against the mockup, desktop and mobile width · **Est:** 2.5 SP
- [x] 5. [backend] `previewOf` removes the colour marks and keeps the escaped ones as text · **Verify:** vitest + lint/typecheck/test/build · **Est:** 0.25 SP
- [x] 6. [frontend] Text colour: mark with its Markdown rules, "A" button and colour row · **Verify:** script over the real modules (round trip with lists, bold and links, escaped marks, pasted colours) + eslint + build + user review in local against the mockup · **Est:** 1.25 SP
- [x] 7. [backend] Summaries carry the whole note in `text`, next to `preview` · **Verify:** vitest + lint/typecheck/test/build · **Est:** 0.25 SP
- [x] 8. [frontend] `NoteText` and `NoteLines`: the note with its format in week and month · **Verify:** headless Chrome with the real views (formats, old note, HTML, long note, month, mobile) + eslint + build + user review in local against the mockup · **Est:** 2 SP
- [x] 9. [infra] Push `master` (backend first, alone; frontend when the user asks) and **validate on production**: old notes open whole and unchanged after a reload; every toolbar button and shortcut; tick a checklist item and reload; paste from Word, a web and a PDF; paste an image; links; colours; whole formatted notes in week and three lines in month; mobile keyboard and toolbar; a note over the limit is not saved · **Verify:** manual (user validation) · **Est:** 1 SP
- [x] 10. [backend] Remove `preview` and `previewOf`, once the frontend is live; docs updated · **Verify:** vitest + lint/typecheck/test/build · **Est:** 0.25 SP
- [x] 11. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 9.75 SP
