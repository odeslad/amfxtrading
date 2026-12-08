# 090 — Pinned positions in the side menu · Design

## Approach
Frontend only, no backend change.

- **Live feed for the whole app**: `useLivePositionsFeed()` moves from `JournalPage` to `AppLayout`, so the live positions store is fed on every screen (the chart included). It is the same REST snapshot + WS `positions` stream; the store already publishes only when something visible changes (spec 019).
- **Pins** (`lib/pinnedPositions.ts`): a `useLocalStorage` list of `posKey`s (`broker:ticket`) under `positions.pinned`, with `isPinned` / `togglePin`. Pins whose ticket a broker no longer reports are pruned, only once that broker has sent its list (so a reload doesn't wipe them before the feed arrives).
- **`PinnedPositions`** (`app/layout/`): bottom of the desktop sidebar; reads the pinned rows with `useLivePositionsByKeys`. Hidden while the sidebar is collapsed; on hover each row shows symbol (green = buy, red = sell) and P&L (green / red, account currency: profit + swap + commission) on one line, broker below. Click → `/chart?broker=…&symbol=…`. Nothing rendered without pins.
- **Journal › Positions**: a first pin column (grey / orange) toggling the pin; on mobile cards a pin icon button.
- **Chart context menu**: `positionSection` adds `Pin` / `Unpin` for market positions (not orders).

## Risks
- Moving the feed to the layout keeps one REST call per app load and the WS handler running everywhere; cost is the same as having Journal open.

## Files
`app/layout/AppLayout.tsx` + CSS, `app/layout/PinnedPositions.tsx` + CSS (new), `lib/pinnedPositions.ts` (new), `features/journal/JournalPage.tsx`, `OpenPositions.tsx`, `PositionCard.tsx`, `features/chart/chartMenu.ts` + `ChartPage.tsx` (handler).

## Mockup
https://claude.ai/artifact/22VjR3m9biZb7gnSuVJ21c — approved. Artboards: 1 sidebar collapsed (empty) and on hover · 2 Journal pin column · 3 chart context menu.
