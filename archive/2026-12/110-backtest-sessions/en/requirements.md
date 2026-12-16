# 110 — Backtest saved sessions

> Status: **closed**
> Epic: [manual-backtesting](../../../epics/manual-backtesting/concept.md), candidate spec 3
> Follows: [109-backtest-positions](../../../archive/2026-12/109-backtest-positions/en/requirements.md)

## Context
Specs 108 and 109 delivered the Backtest section: the replay, fictitious positions and orders, the notebook and the drawings. All of it lives in the memory of the page, so reloading, closing the browser or loading another pair loses the work. This spec lets the operator keep a session and continue it later, on any device.

## Affected layers
- db
- backend
- frontend

## User stories
- As an operator, I want to save the session I am working on, so that a reload or the end of the day does not lose it.
- As an operator, I want a list of my saved sessions with their result, so that I can find one and see how it went.
- As an operator, I want to reopen a session and continue exactly where it stopped, so that I can practise a long stretch over several days.
- As an operator, I want to rename and delete sessions, so that the list stays tidy.

## Acceptance criteria

### Saving
- AC 1. WHEN a date is loaded THEN the notebook offers Save. Saving asks for a name, proposed from the pair and the date of the instant, and keeps the session for the user.
- AC 2. A saved session keeps: broker, pair, instant, step, the timeframes of the charts and whether the second chart is open, the spread, the open positions, the pending orders, the closed trades, a question waiting for an answer, and the drawings of the session.
- AC 3. WHEN a saved session is open and something of AC 2 changes THEN it is saved again by itself, without asking. The notebook shows whether everything is saved, is being saved, or could not be saved.
- AC 4. WHEN a save fails THEN the section says so and tries again with the next change; the work in the page is not lost.
- AC 5. A session that was never saved behaves as today: leaving or reloading loses it.

### List
- AC 6. The section has a list of the user's saved sessions, newest change first: name, broker, pair, the instant it is at, number of closed trades, total in R, and when it was last saved.
- AC 7. A session can be renamed and deleted from the list; deleting asks for confirmation. Two sessions of the user cannot have the same name.
- AC 8. WHEN the user has no saved sessions THEN the list says so and how to save one.

### Reopening
- AC 9. WHEN the operator opens a session of the list THEN the section shows it as it was saved: broker, pair, charts, instant, positions and orders on the charts, the notebook and the drawings.
- AC 10. WHEN a session is reopened THEN going back undoes as if the page had never been closed (spec 109, AC 15).
- AC 11. WHEN there is unsaved work with open positions, pending orders or closed trades and the operator opens another session THEN the section asks first.
- AC 12. WHEN the broker or the pair of a saved session is no longer available to the user THEN the session stays in the list, cannot be opened, and says why.
- AC 13. The name of the open session is visible in the section. Sessions are per user: the same list on every device.

### New session and changes of date
- AC 14. The section offers New session: it leaves the saved session as it is and starts an empty one that is not saved.
- AC 15. WHEN a saved session is open and the operator loads another date, presses Random or changes broker or pair THEN the saved session follows: it keeps its closed trades and moves to the new place, as the notebook does today (spec 109, AC 19).
- AC 16. Reset on a saved session empties it and saves it empty; the session stays in the list.

## Out of scope
- Statistics across sessions.
- Sharing a session with another user.
- Exporting a session.
- Several pairs in one session.
- Text or screenshots per trade.
- Mobile.
