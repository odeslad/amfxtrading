# 080 — Engine tunable rules

> Status: **closed**
> Follows [077-watchlist-engine-core](../../077-watchlist-engine-core/en/requirements.md) and [079-engine-log](../../079-engine-log/en/requirements.md).

## Context
The engine risks a fixed 0.5% per 1R, opens no new trades from 22:45 to 02:00 (Madrid) and skips a signal when the spread is over 2× its 10-minute average. These three rules are fixed in the code and shown in the "Session rules (fixed)" box. The trader wants to choose them on the engine screen.

## Affected layers
- db · backend · frontend

## User stories
- As a trader, I want to choose the risk per 1R, so that I can raise it once the engine proves itself.
- As a trader, I want to choose the hours with no new trades, so that I can avoid the session's quiet or wide-spread hours.
- As a trader, I want to choose the spread filter (limit and window), or turn it off, so that I can tune how strict it is.

## Acceptance criteria
- AC 1. WHEN I open Desk › Engine THEN "Risk per 1R" is a list: 0.25, 0.5, 0.75, 1, 1.5, 2 % of balance (default 0.5).
- AC 2. WHEN I open Desk › Engine THEN "No new trades" has two lists, from (20:00–22:45) and until (00:00–06:00), in 15-minute steps (default 22:45 → 02:00, Madrid).
- AC 3. WHEN I open Desk › Engine THEN "Spread filter" has two lists: limit 1.5×, 2×, 3× or Off, and window 5, 10, 15 or 30 min (default 2×, 10 min). With Off the window list is disabled.
- AC 4. WHEN I change any of them THEN it is saved at once, applies from the next signal (open trades keep their lots) and a `settings` line in the log shows the new values.
- AC 5. WHEN a signal arrives inside the chosen no-trade hours THEN it is skipped with "Outside <until>–<from>".
- AC 6. WHEN the spread is over the chosen limit × its average over the chosen window THEN the signal is skipped; with Off no signal is skipped for spread.
- AC 7. WHEN I look at the "Session rules (fixed)" box THEN it shows only the fixed rule: every trade closed and every limit cancelled at 22:45.

## Out of scope
- Changing the 22:45 close.
- Per-account values (one set for all accounts, as today).
