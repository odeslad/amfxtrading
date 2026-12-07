# 075 — Watchlist: split view, list day and active entry

> Status: **closed**
> Follows: [073 — Watchlist](../../073-watchlist/en/requirements.md) · [074 — Watchlist signal detail](../../074-watchlist-signal-detail/en/requirements.md)

## Context
The watchlist (073) lists today's pairs live and the detail (074) shows every signal of one pair on one day under the list, in one page scroll. To work with both at once the trader wants the detail beside the list on screen, to study a past day in the list itself, and to see at a glance which entry is live right now.

## Affected layers
- backend (the watchlist of a past day)
- frontend (split layout, list day selector, active entry mark)

## User stories
- As a trader, I want the list and the detail on one screen with their own scroll, so that I can read a pair's signals without losing the list.
- As a trader, I want to pick the day of the list, so that I can review how the watchlist looked on a past day.
- As a trader, I want to see which pair has an entry open to take right now, so that I do not miss it.

## Acceptance criteria
- AC 1. WHEN I press the detail button of a pair on desktop THEN the screen splits: the list takes the upper two thirds and the detail the lower third, each with its own scroll; with no detail open the list takes the whole screen.
- AC 2. WHEN I close the detail THEN the list takes the whole screen again.
- AC 3. WHEN I am on mobile THEN the detail stays under the list in one scroll, as today.
- AC 4. WHEN the list is shown THEN a day selector (default today) sits with the other filters.
- AC 5. WHEN I pick a past day THEN the list shows every pair tracked that day, rebuilt from the stored candles with the same rules, its values as at the end of that day (distances, M5 state, signals, R, Day R…), and it does not move live; From, Target, Broker and Total keep working.
- AC 6. WHEN I open the detail from the list THEN its day takes the list's day; the detail keeps its own day selector afterwards.
- AC 7. WHEN a pair's last signal crossed on the M5 candle that just closed (today, during the next 5 minutes) THEN a blinking orange dot shows next to its symbol, and it goes away when that candle closes.
- AC 8. WHEN the list shows a past day THEN no active entry mark is shown.
- AC 9. WHEN the detail shows a signal THEN it also shows its MAE before the MFE (the furthest the price went against the trade between the entry and the MFE, in R never below -1R and in pips) and its time; the "MFE p" column is named "MFE Pips".

## Out of scope
- A chart in the detail.
- Resizing the split by dragging.
