# 066 — Notebook rich text editor

> Status: **approved**
> Parent: [065-daily-notebook](../../../archive/2026-11/065-daily-notebook/en/requirements.md)

## Context
The daily notebook (spec 065) stores each note as plain text. Notes with lists or sections are hard to read, and text pasted from a PDF keeps its line cuts and "•" characters. This spec turns the note into a rich text editor (Tiptap): the format shows while writing, and the note is still stored as text, in Markdown.

## Affected layers
- backend · frontend

## User stories
- As a trader, I want to give format to my notes while I write, so that they are easy to read later.
- As a trader, I want to paste text from other places and have it look right, so that I do not fix it by hand.

## Acceptance criteria
- AC 1. WHEN the user opens a day THEN the note is shown with its format and can be edited in place, with no separate edit and view modes.
- AC 2. WHEN the user uses the toolbar THEN they can apply heading, bold, italic, bullet list, numbered list, checklist, quote, link, undo and redo, and the active formats are highlighted.
- AC 3. WHEN the user types Markdown shortcuts (`# `, `- `, `1. `, `[ ] `, `> `, `**bold**`) or Ctrl+B / Ctrl+I / Ctrl+Z THEN the format is applied.
- AC 4. WHEN the user ticks a checklist item THEN the note is saved with it ticked.
- AC 5. WHEN the note changes THEN it is saved automatically as in spec 065; opening a note without editing it never changes or saves it.
- AC 6. WHEN a note is saved and opened again THEN it has the same format and text.
- AC 7. WHEN an existing plain text note is opened THEN all its text is there and its line breaks are kept.
- AC 8. WHEN the user pastes formatted text (Word, web) THEN the supported formats are kept and the rest becomes plain text.
- AC 9. WHEN the user pastes plain text with lines that start with "•" THEN they become a bullet list, and a line cut inside a sentence is joined.
- AC 10. WHEN the user pastes an image THEN it is uploaded to Screenshots, as in spec 065.
- AC 11. WHEN the week shows a note THEN it shows all of it with its format, in the column of its day; WHEN the month shows it THEN it shows its first three lines with bold and colours. No Markdown symbols and no HTML run; clicking opens the day.
- AC 12. WHEN the user follows a link THEN it opens in a new tab; only http, https and mailto links are accepted, and HTML inside a note is never executed.
- AC 13. WHEN the note is used on mobile THEN the toolbar scrolls sideways and its buttons are at least 44 px high.
- AC 14. The editor is downloaded only when a day of the notebook is opened.
- AC 15. WHEN the saved text would exceed 20 000 characters, Markdown symbols included, THEN it is not saved and the user is told.
- AC 16. WHEN the user picks a colour in the toolbar THEN the selected text, or what is typed next, takes it: green, red, orange, blue or gold; the X removes it, and the current colour is highlighted. Links keep the link colour.
- AC 17. WHEN coloured text is saved and opened again THEN it keeps its colour; text that looks like a colour mark but was typed or pasted stays as text, the calendar shows no marks, and colours of pasted text are dropped.

## Out of scope
- Images inside the text, tables, colours outside the palette, background colours, fonts and code blocks.
- Rich text anywhere else in the app.
- Editing as raw Markdown.
- Rewriting the notes already saved.
