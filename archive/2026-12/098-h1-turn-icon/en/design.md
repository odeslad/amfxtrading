# 098 — H1 turn icon on the watchlist row · Design

## Approach
Frontend only. A row already carries `daySignals` (each with its `direction`) and its current `direction`, so `turnedFrom(row)` in `watchlistFormat.ts` returns the opposite side when any day signal goes the other way, otherwise null. `WatchlistTable` renders a small `TurnMark` next to the side in the table column and in the mobile card: a plain gold turn glyph (↻), no box, with `title` and `aria-label` "H1 trend turned today: earlier signals were SELL". The icon reads the row before the variant filter, so a turn shows even when the variant drops the earlier signals.

## Files
- `frontend/src/features/watchlist/watchlistFormat.ts` (+ test): `turnedFrom`.
- `frontend/src/features/watchlist/WatchlistTable.tsx` and its `.module.css`: `TurnMark`.
- `frontend/src/features/watchlist/WatchlistPage.tsx`: the variant row keeps the day's full `daySignals` for the mark.

## Risks
None for other layers; the backend contract does not change.

## Mockup
https://claude.ai/artifact/CYoVv3LCyzuUJF9MfTRuzX — artboards: 1 desktop table with the tooltip open · 2 mobile card.
