# 071 — Alerts: on-screen notice and delete with Del

> Status: **closed**

## Context
When a price alert or a moving average cross alert fires, the app plays the alert sound and the chart's bell flashes, but nothing on screen says which alert fired. On the chart an alert line can already be selected, but the Del key only deletes drawings; an alert is deleted from the alerts panel.

## Affected layers
- frontend

## User stories
- As a trader on desktop, I want a notice that says which alert fired and stays until I close it, so that I do not miss it when I am not looking.
- As a trader, I want to jump from that notice to the chart of the alert, so that I can see the move at once.
- As a trader, I want to delete the selected alert with Del, as I do with drawings, so that I do not have to open the alerts panel.

## Acceptance criteria
- AC 1. WHEN a price alert of the user fires on desktop (wider than 768 px) THEN a notice appears on any screen with the broker, the symbol, the price and the direction (e.g. `DARWINEX · EURUSD crossed above 1.10000`).
- AC 2. WHEN a moving average cross alert of the user fires on desktop THEN the notice shows the broker, the symbol, the timeframe and the direction (e.g. `Cross · DARWINEX · GBPUSD · H1 · up`).
- AC 3. The notice stays until the user closes it; several notices stack, newest on top.
- AC 4. WHEN the user clicks View on a notice THEN the app opens the chart on that broker and symbol (and the alert's timeframe for a cross alert) and the notice closes.
- AC 5. On mobile no notice is shown; sound and push work as today.
- AC 6. WHEN an alert line is selected on the chart and the user presses Del THEN the alert is deleted without confirmation and a short "Alert deleted" notice is shown; Del keeps deleting the selected drawing when no alert is selected.
- AC 7. A locked chart does not delete alerts with Del.

## Out of scope
- Changes to how alerts fire, their sound or Web Push.
- Per-drawing style of trendlines and rectangles (spec 072).
