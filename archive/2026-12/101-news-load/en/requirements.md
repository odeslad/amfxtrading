# 101 — Measure the news freeze

> Status: **closed**

## Context
During high-impact news (2026-12-09 20:00 and 2026-12-10 14:30 Madrid), the app freezes while MT4 keeps working: the accounts turn grey, the charts lose their price and the page stops responding.

What we know:
- **A grey account means no live data from the EA.** A card turns grey when the last account data for it came from `account.json`, the file the EA writes each minute, instead of the pipe, which brings it every second. So during the freeze the backend was most likely not getting the EA's pipe messages. The reason could be the state EA stalling, or the backend not reading the pipe in time.
- **Darwinex showed the same signs on 2026-12-09.** Its pipe stayed "connected" while its EA sent nothing for a few minutes, and MT4 kept trading.
- **The server's CPU** goes from about 25 % to about 50 % at the news (8 cores). The 11 MT4 terminals take most of it.
- **What is not recorded:**
  - how many messages each EA sends per minute, and the longest silence;
  - the backend's own CPU and its delay;
  - the messages the backend drops to a slow page. The log lines for those carry no time and no reason.

So we cannot yet tell whether the EA, the backend or the page jams. This spec only **measures**, so that the next news release shows it. The fix comes in a following spec, with the data.

## Affected layers
- db · backend

## User stories
- As the operator, I want a minute-by-minute record of each EA's pipe, the backend and the connection to my page, so that the next freeze shows which one jammed.

## Acceptance criteria
- AC 1. WHEN a minute ends THEN for each broker the backend stores how many pipe messages arrived (ticks, positions, account) and the longest gap between two of them, in seconds.
- AC 2. WHEN a minute ends THEN the backend stores its own CPU (% of one core) and its event loop delay (mean and max, ms).
- AC 3. WHEN a minute ends THEN the backend stores how many messages it dropped to pages and how many connections it cut.
- AC 4. WHEN the backend drops messages to a page or cuts its connection THEN it logs a line with the time, the user and how much was waiting, at most once per page per minute; connect and disconnect lines carry the time.
- AC 5. WHEN measuring THEN nothing else changes: the same messages reach the pages, and the cost stays under 1 % of one core.
- AC 6. WHEN the next news release comes THEN, from the stored minutes, Claude reports which part jammed: an EA's pipe went silent, the backend was busy, or the page fell behind.

## Out of scope
- Any fix (a following spec, once the data is in).
- Showing these figures in the app: Claude reads them from the database. They can go into Settings › Server later if useful.
