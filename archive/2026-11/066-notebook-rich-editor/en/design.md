# 066 — Notebook rich text editor · Design

## Approach
The `TextArea` of the day note becomes a Tiptap editor. `notebook_notes.text` keeps holding the note, now as Markdown: no migration, same routes, same autosave.

### Alternatives
| Option | For | Against |
|---|---|---|
| **Tiptap + Markdown (chosen)** | Headless, uses our design system; readable text in the database | About 152 KB gzip, loaded on demand |
| Tiptap + JSON or HTML | Exact round trip | Not readable without the editor; old notes need a format flag |
| MDXEditor | Ready-made toolbar | Own styling, heavier |
| Lexical | Light | More code of our own |

### Dependencies (frontend, MIT, 3.35)
`@tiptap/core`, `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/markdown`, `@tiptap/extension-list`, `@tiptap/extensions`.

## Checked with the real packages
- Heading, bold, italic, link, lists, checklist and quote come back the same; `breaks: true` keeps single line breaks (stored as two spaces and a line break).
- `javascript:` links lose their address; `<script>` is dropped, not executed.
- **Trailing empty paragraph**: the editor adds one after a list or quote. The text is trimmed at the end, and only a change made by the user updates the draft (AC 5).
- **HTML in Markdown is interpreted**: an old note with `<...>` would lose text. Raw `<` is escaped before loading; the editor itself already writes `&lt;` (AC 7, AC 12).
- `*`, `_`, `<` and `&` are stored escaped (`\*`, `&lt;`), so the preview undoes it (AC 11).

## Backend
- `services/notebook-preview.ts`: `previewOf(markdown)` removes block marks, emphasis, link addresses and escapes, decodes the entities, collapses blank lines, then cuts at `PREVIEW_LENGTH`. No dependency. `services/notebook.ts` uses it; contracts unchanged.

## Frontend
- `features/notebook/editor/NoteEditor.tsx`: props `markdown`, `invalid`, `compact`, `onChange`, `onBlur`; loaded with `React.lazy` from `DayNote` (AC 14), the only reason for its default export.
- `editor/EditorToolbar.tsx` (`aria-pressed` on active formats) and `editor/LinkPopover.tsx` (address, Apply, Remove, Open).
- `editor/noteMarkdown.ts`: escape on load, trim on save.
- `editor/pastedText.ts`: for plain text only. "•" lines become list items; a line is joined to the previous one when that one does not end in `.`, `:`, `;`, `?` or `!` and the next starts in lower case. Ctrl+Z undoes it (AC 9).
- Files pasted in the editor are left to the day note's paste handler (AC 10).
- Links open in a new tab with `noopener noreferrer`: Ctrl+click on desktop, Open in the popover on mobile (AC 12).
- `DayNote`: the 20 000 limit applies to the Markdown (AC 15); the editor fills the height.
- New icons in `shared/ui/icons`.

## Text colour (added after the local review of task 4)
- Stored as `{green}text{/}` around the text, only with the names green, red, orange, blue and gold: no HTML and no CSS in the note. A mark typed as text is stored escaped (`\{`), so it opens as text (AC 17). The marks count for the 20 000 limit.
- Alternatives: `==text==` highlight (one colour only); `<span style>` (HTML in the note); a free colour picker (hard to read on the dark background).
- `editor/textColor.ts`: Tiptap mark with its Markdown rules, rendered with a data attribute and coloured in CSS from the design variables; no `parseHTML` for pasted styles. No new dependency.
- `editor/ColorRow.tsx`: row under the toolbar, opened by the "A" button; five colours and an X. Opening it closes the link row and the other way round.
- `previewOf` removes the marks before undoing the escapes.
- **Notes already saved**: none has colours; a note with `{green}` written by hand before this task would take the colour.

## Formatted calendar (added after the review of task 6)
- **Contract**: each summary gains `text`, the whole note. `preview` stays until the new frontend is live, because the old one reads it while the backend is deployed first; then it goes with `previewOf`.
- `noteTokens.ts` reads the Markdown with `marked` and the same colour and crossing rules as the editor (`editor/noteColors.ts`, `editor/noteOverlaps.ts`, free of Tiptap). `NoteText.tsx` draws the tokens as React elements, never as HTML: `NoteText` in the week, `NoteLines` in the month.
- **Dependency**: `marked` 17 (MIT), already installed by `@tiptap/markdown`, now declared.
- The calendar does not load the editor (AC 14).

## Files
Backend: `services/notebook.ts`, `services/notebook-preview.ts` and its test. Frontend: `features/notebook/DayNote.tsx`, `features/notebook/editor/*`, `shared/ui/icons`, `package.json`. Docs: `.claude/CLAUDE.md`, `backend/docs/architecture.md`.

## Risks
- Joining lines is a heuristic: it may join a line meant to be separate.
- iOS keyboard and selection are validated on the user's phone.
- The frontend has no test runner: the round trip and the paste rules are checked with a script over the real modules, and recorded.

## Mockup
https://claude.ai/artifact/JgoCGbiy2sWqPLR3LmUEut, row "066 · Rich text editor": `EditorDay`, `EditorEmpty`, `EditorLink`, `EditorTooLong`, `EditorMobile`, `EditorColor`, `EditorColorMobile`; row "066 · Formatted calendar": `WeekFull`, `WeekFullMobile`, `MonthFormat`.
