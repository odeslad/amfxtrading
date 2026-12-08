# 090 — Pinned positions in the side menu

> Status: **closed**

## Context
Following an open position means going to Journal › Positions, which leaves the chart. The desktop side menu (44 px, opens on hover to 180 px) has free space below the sections.

## Affected layers
- frontend

## User stories
- As a trader, I want to pin open positions and see them at the bottom of the side menu, so that I can follow them from the chart without going to Journal.

## Acceptance criteria
- AC 1. WHEN I click the pin on a row of Journal › Positions THEN that position is pinned (clicking again unpins it).
- AC 2. WHEN I right-click a position on the chart THEN the context menu offers Pin / Unpin.
- AC 3. WHEN the side menu is collapsed THEN each pinned position shows as a green (profit) or red (loss) dot with its P&L abbreviated.
- AC 4. WHEN the side menu opens on hover THEN each pinned position shows pair, broker, side (buy/sell) and live P&L.
- AC 5. WHEN I click a pinned position THEN the chart opens on that broker and pair.
- AC 6. WHEN a pinned position closes THEN it leaves the list by itself.
- AC 7. The pins are kept on the device and survive a reload.

## Out of scope
- Pending orders; mobile (there is no side menu on mobile); syncing pins between devices.
