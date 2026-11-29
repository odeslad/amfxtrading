# 066 — Notebook rich text editor · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend → frontend.

- [ ] 1. [backend] `previewOf` in `services/notebook-preview.ts`, used by the note summaries · **Verify:** vitest (marks, escapes, entities, links, old plain notes, length) + lint/typecheck/test/build · **Est:** 0.75 SP
- [ ] 2. [docs] `.claude/CLAUDE.md` and `backend/docs/architecture.md`: the note is Markdown, plain preview · **Verify:** manual read, the two documents agree · **Est:** 0.25 SP
- [ ] 3. [frontend] Add the Tiptap packages, `noteMarkdown.ts` and `pastedText.ts` · **Verify:** script over the real modules (round trip, old notes, raw `<`, pasted "•" and cut lines) + eslint + build · **Est:** 1 SP
- [ ] 4. [frontend] `NoteEditor` with toolbar, icons and link popover, loaded on demand in `DayNote`; image paste, autosave and limit kept · **Verify:** eslint + build (editor in its own chunk) + user review in local against the mockup, desktop and mobile width · **Est:** 2.5 SP
- [ ] 5. [infra] Push `master` (backend first, alone; frontend when the user asks) and **validate on production**: old notes open whole and unchanged after a reload; every toolbar button and shortcut; tick a checklist item and reload; paste from Word, a web and a PDF; paste an image; links; previews in month and week without symbols; mobile keyboard and toolbar; a note over the limit is not saved · **Verify:** manual (user validation) · **Est:** 1 SP
- [ ] 6. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 5.75 SP
