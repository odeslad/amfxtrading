# 078 — Desk section

> Status: **closed**

## Context
The main menu has seven entries: Journal, Notebook, Chart, Stats, Watchlist, Engine (spec 077) and Settings. Notebook, Stats, Watchlist and Engine are the trader's study and automation tools; together they crowd the menu. This spec groups them under one new section, **Desk**, built like Settings: a side list of its parts on the left and the chosen part on the right; on a phone, the list first and then the part.

## Affected layers
- frontend

## User stories
- As a trader, I want a short main menu (Journal, Chart, Desk, Settings), so that I find the daily screens at once.
- As a trader, I want Watchlist, Stats, Engine and Notebook inside Desk, listed like the parts of Settings, so that the study tools live together.
- As a trader, I want my old links and bookmarks to keep working, so that nothing breaks.

## Acceptance criteria
- AC 1. WHEN I open the app THEN the main menu shows, in this order, Journal, Chart, Desk and Settings, and nothing else.
- AC 2. WHEN I open Desk on a computer THEN I see a side list (Watchlist, Stats, Engine, Notebook) in the style of Settings, with the chosen part to its right; Watchlist is chosen when none is.
- AC 3. WHEN I choose a part THEN the address is `/desk/<part>` (`/desk/watchlist`, `/desk/stats`, `/desk/engine`, `/desk/notebook`), the back button returns to the previous part and a reload keeps it.
- AC 4. WHEN I open Desk on a phone THEN I see the list first; choosing a part shows it with a way back to the list, as in Settings.
- AC 5. WHEN a part has its own tabs or address options (Watchlist and Stats tabs, `?tab=`, a Notebook day) THEN they work as today inside Desk.
- AC 6. WHEN I open an old address (`/watchlist`, `/stats`, `/engine`, `/notebook`, `/schemas`, with or without options) THEN I land on the same place inside Desk, options kept.
- AC 7. WHEN any screen links to one of these parts (alerts, chart, journal) THEN the link leads to its place inside Desk.

## Out of scope
- Changing what Watchlist, Stats, Engine or Notebook show or do.
- Journal, Chart and Settings, apart from the menu.
- The engine's Status tab (next engine spec).
