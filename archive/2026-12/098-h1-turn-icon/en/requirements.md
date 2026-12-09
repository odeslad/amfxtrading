# 098 — H1 turn icon on the watchlist row

> Status: **closed**

## Context
A pair can join the watchlist one way, give signals, and join again the other way when the H1 EMAs cross. The row then shows the current side (e.g. BUY) while its signal count and Day R still add up the earlier signals (e.g. SELL). On 2026-12-09, AUDUSD on Darwinex showed BUY with 2 signals and +1.15R, and both signals were sells. The signal detail already tells the whole story; the row only needs to say that the trend turned.

## Affected layers
- frontend

## User stories
- As the operator, I want a mark on the row when the H1 trend turned during the day, so that I know to open the detail before reading its signals and Day R.

## Acceptance criteria
- AC 1. WHEN any of the row's signals that day goes the other way from the row's side THEN a turn icon shows next to the side, in the table and in the mobile card.
- AC 2. WHEN the user hovers or focuses the icon THEN it reads "H1 trend turned today: earlier signals were SELL" (or BUY).
- AC 3. WHEN every signal of the day goes the row's way, or there is none THEN no icon shows.

## Out of scope
- A turn with no signal before it (the row does not know the earlier side).
- Changing how Signals and Day R count.
