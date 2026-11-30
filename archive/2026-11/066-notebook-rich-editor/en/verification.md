# 066 — Notebook rich text editor · Verification

| Task | Mechanism | Outcome | Est | Actual |
|---|---|---|---|---|
| 1 | vitest + lint/typecheck/test/build | ✅ | 0.75 SP | 0.25 SP |
| 2 | manual read | ✅ | 0.25 SP | 0.25 SP |
| 3 | script over the real modules + eslint + build | ✅ | 1 SP | 0.5 SP |
| 4 | eslint + build + headless Chrome + user review in local | ✅ | 2.5 SP | 2.5 SP |
| 5 | vitest + lint/typecheck/test/build | ✅ | 0.25 SP | 0.25 SP |
| 6 | script + headless Chrome + eslint + build + user review in local | ✅ | 1.25 SP | 1.5 SP |
| 7 | vitest + lint/typecheck/test/build | ✅ | 0.25 SP | 0.25 SP |
| 8 | headless Chrome + eslint + build + user review in local | ✅ | 2 SP | 2 SP |
| 9 | manual (user validation) | ✅ | 1 SP | 0.5 SP |
| 10 | vitest + lint/typecheck/test/build | ✅ | 0.25 SP | 0.25 SP |
| 11 | manual | ✅ | 0.25 SP | 0.25 SP |
| **Total** | | | **9.75 SP** | **8.5 SP** |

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

## Task 4 — [frontend] the editor
- Real components in headless Chrome ✅: opening changes nothing; ticking saves; every format button with `aria-pressed`; undo and redo; PDF, plain, HTML and Word paste; an image alone reaches the uploader; `javascript:` link refused, `example.com` stored as `https://example.com`.
- `npx eslint` ✅ · `npm run build` ✅, editor in its own chunk (150 KB gzip).
- User review in local ✅ ("esta bien"). Left for production: iOS keyboard, real image upload.
- **Deviation**: named export with `.then` in `React.lazy`; headings at `--text-2xl`.

## Task 5 — [backend] colour marks in the preview
- 2 new tests ✅: marks of the palette removed (lists, bold, two lines); unknown, unclosed, empty and escaped marks stay as text.
- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm test` ✅ · `npm run build` ✅.

## Task 6 — [frontend] text colour
- Script over the real modules: lists, bold, links, headings, escaped, unknown and unclosed marks come back the same; 800 random colour mixes, 0 differences ✅.
- Headless Chrome ✅: pick, change, remove, colour for what is typed next, pasted colours dropped; the task 4 checks still pass. eslint ✅ · build ✅.
- **Found and fixed (task 4)**: bold and italic that crossed came back as `<em>` / `<strong>` text; `overlapTags.ts` reads them and the preview drops them (separate backend commit).
- **Known limits**: bold that ends inside a word where a colour starts or ends shows `**` when reopened (13 of 400 random mixes); bold, italic and colour crossing failed in 4 of 400. The text is kept. Inline code with a colour mark gets a visible `\`.

## Task 7 — [backend] whole note in the summaries
- `listSummaries` test extended. lint ✅ · typecheck ✅ · 285 tests ✅ · build ✅.

## Task 8 — [frontend] formatted calendar
- Headless Chrome with the real views ✅: every format, nested lists, checklist, links, escaped marks, HTML shown as text, old plain note, long note to the end, month with three lines, mobile. eslint ✅ · build ✅. Editor round trip unchanged after sharing the rules ✅.
- User review in local with real notes ✅. Not tested: iOS.

## Task 9 — [infra] production validation
- Backend pushed first and alone, then the frontend; both deploys green. The local commits were reordered to allow it. The user validated on production (2026-11-30) ✅.

## Task 10 — [backend] no preview
- `preview`, `previewOf` and `notebook-preview.ts` removed; documents updated. lint ✅ · typecheck ✅ · 276 tests ✅ · build ✅.

## Close
- Both builds pass. Total: estimated 9.75 SP, actual 8.5 SP. Calibration: the rules and the push took less than estimated; the colour slightly more, because of crossing marks.
- Agreed on the way: text colour and formatted calendar. Known limits: see task 6. Nothing pending on the user.
