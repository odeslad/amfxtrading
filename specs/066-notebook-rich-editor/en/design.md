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

## Files
Backend: `services/notebook.ts`, `services/notebook-preview.ts` and its test. Frontend: `features/notebook/DayNote.tsx`, `features/notebook/editor/*`, `shared/ui/icons`, `package.json`. Docs: `.claude/CLAUDE.md`, `backend/docs/architecture.md`.

## Risks
- Joining lines is a heuristic: it may join a line meant to be separate.
- iOS keyboard and selection are validated on the user's phone.
- The frontend has no test runner: the round trip and the paste rules are checked with a script over the real modules, and recorded.

## Mockup
https://claude.ai/artifact/JgoCGbiy2sWqPLR3LmUEut, row "066 · Rich text editor": `EditorDay`, `EditorEmpty`, `EditorLink`, `EditorTooLong`, `EditorMobile`.
