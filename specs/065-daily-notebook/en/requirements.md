# 065 — Daily notebook

> Status: **approved**

## Context
The Journal shows what the accounts did (Accounts, Positions, Orders, History), but there is no place to write down what the trader thought, saw or decided on a given day. Today those notes live outside the app, apart from the trades they talk about. This spec adds a Notebook as its own section of the app (beside Journal, not inside it): one note per day, with free text, links to trades and screenshots, and a calendar that shows which days have a note.

## Affected layers
- db · backend · frontend

## User stories
- As a trader, I want to write one note for a given day, so that I keep a diary of my trading.
- As a trader, I want to link trades to a day's note, so that I can see what I wrote next to the trades it talks about.
- As a trader, I want to attach screenshots to a note, so that I keep the chart as I saw it.
- As a trader, I want to open the notebook on a calendar by month, week or day, so that I can see at a glance which days I wrote about and go back to them.

## Acceptance criteria
- AC 1. WHEN the user opens the Notebook section from the main menu THEN a calendar of the current month is shown, and each day that has a note is marked.
- AC 2. WHEN the user switches between month, week and day views THEN the calendar shows that range, and arrows move to the previous / next range and "Today" goes back to the current one.
- AC 3. WHEN the calendar shows a day with a note THEN it shows a preview (start of the text, number of linked trades, number of screenshots), and only the user's notes appear: no P&L, results or trade colours.
- AC 4. WHEN the user opens a day THEN they can write or edit that day's note; there is at most one note per day and user.
- AC 5. WHEN the user edits the text THEN it is saved automatically (no Save button), and the saved state is visible.
- AC 6. WHEN the user links trades THEN they pick from the trades closed or opened on that day (any broker), they can also search other days, and each linked trade shows broker, symbol, type, lots and result; removing a link does not touch the trade.
- AC 7. WHEN the user attaches a screenshot (file picker, drag and drop or paste on desktop; file or camera roll on mobile) THEN it is uploaded to the server and shown as a thumbnail; clicking it opens it full size; it can be deleted.
- AC 8. WHEN a screenshot is not an image (PNG, JPEG, WebP) or is larger than 10 MB THEN it is rejected with a clear message.
- AC 9. WHEN a note is left with no text, no trades and no screenshots THEN it is deleted, and the day stops being marked.
- AC 10. WHEN a note is deleted THEN its screenshot files are deleted from the server disk.
- AC 11. WHEN the user is on mobile THEN the calendar and the note are usable with touch (day list on mobile instead of a cramped month grid if needed).
- AC 12. Only the note's owner can read, change or see its screenshots (screenshots served behind auth, not as public files).

## Out of scope
- Several notes per day, tags, mood ratings or templates.
- Showing P&L or trade results on the calendar.
- Rich text formatting (bold, lists); plain text with line breaks only.
- Search across notes' text.
- Sharing notes or exporting them.
- Backups of the screenshot folder beyond what the server already has.
