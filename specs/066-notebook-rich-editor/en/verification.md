# 066 — Notebook rich text editor · Verification

| Task | Mechanism | Outcome | Est | Actual |
|---|---|---|---|---|
| 1 | vitest + lint/typecheck/test/build | ✅ | 0.75 SP | 0.25 SP |
| 2 | manual read | ✅ | 0.25 SP | 0.25 SP |
| 3 | script over the real modules + eslint + build | ✅ | 1 SP | 0.5 SP |

## Task 1 — [backend] plain preview
- `services/notebook-preview.ts`, used by `listSummaries`; `notebook-preview.test.ts`, 6 tests ✅: block marks, emphasis and links, escapes and entities, old plain note, hard breaks, length.
- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm test` ✅ (282 tests) · `npm run build` ✅. One full run had the known timing failure in `bridge/pipe-reader.test.ts` (unrelated, see spec 065); the next full run passed.

## Task 2 — [docs]
- `.claude/CLAUDE.md` and `backend/docs/architecture.md` read side by side: Markdown note, plain preview; they agree.

## Task 3 — [frontend] Tiptap, opening, saving and pasting rules
- Seven `@tiptap/*` 3.35.1 packages. `editor/noteMarkdown.ts` and `editor/pastedText.ts`, with no UI yet.
- Script in jsdom with the real packages and modules, 23 notes: every format, plain notes, symbols, HTML, indented lines, fences, tables, images, link definitions, backslashes. All keep their text and a second open–save gives the same Markdown ✅. The user's PDF text gives a paragraph and a list with the cut lines joined ✅; plain text without "•" or cuts is left alone ✅.
- **Deviation**: code and strikethrough stay in the editor without a button, because without them an old indented or fenced text was lost. HTML tags inside a code block show as `&lt;`; a table written by hand shows on one line.
- `npx eslint` ✅ · `npm run build` ✅.
