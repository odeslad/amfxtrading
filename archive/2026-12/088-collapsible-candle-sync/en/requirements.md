# 088 — Collapsible candle sync

> Status: **closed**

## Context
Settings › Data (spec 049) shows one open block per broker with a five-row table each. With six brokers the page needs a lot of scrolling to find the one to sync.

## Affected layers
- frontend

## User stories
- As the operator, I want each broker block collapsed to a one-line summary, and to open only the one I need, so that I see every broker at a glance.

## Acceptance criteria
- AC 1. WHEN Settings › Data opens THEN every broker block is collapsed unless it was left open on this device.
- AC 2. WHEN a block is collapsed THEN its header shows the dot, the broker, its state and a summary: candles per timeframe (`M5 2 047 · … · D1 1 681`) and the last sync; while syncing, the progress bar instead.
- AC 3. WHEN the user clicks the header (or the chevron) THEN the block opens with today's table and Sync selected; clicking again closes it.
- AC 4. WHEN the page is reloaded THEN the open blocks stay open on that device.
- AC 5. WHEN the user presses Expand all / Collapse all THEN every block opens / closes.
- AC 6. A broker whose EA is not connected has no chevron and cannot open.
- AC 7. On mobile the summary wraps to a second line.

## Out of scope
- Changing the sync itself, the table or the targets.
