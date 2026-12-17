# 111 — Day, Week and Month P&L when a new account is connected

> Status: **draft**

## Context
Journal › Accounts shows a Day, Week and Month P&L per account, measured from the equity at the start of each period minus the deposits and withdrawals made since ([spec 068](../../../archive/2026-12/068-day-pnl-from-2300/en/requirements.md), [spec 069](../../../archive/2026-12/069-week-month-pnl/en/requirements.md)). The backend identifies an account only by its broker name, so it does not notice when a different account is connected under the same name, and it counts the opening deposit of a new account as money added during the period.

On 17 Dec 2026 the FTMO terminal changed from account 431069480 (80k, equity 71 999.49) to account 1420832358 (100k). With nothing traded, Accounts showed Day −100 000.00 and Week and Month +28 000.51: the day subtracted the opening deposit of 100 000, and the week and month started from the last stored equity of the old account.

## Affected layers
- db · backend

## User stories
- As a trader, I want the Day, Week and Month P&L of an account I have just connected to start at 0, so that the figures show only what I have made or lost on that account.

## Acceptance criteria
- AC 1. The backend recognises an account by its broker name and its account number.
- AC 2. WHEN an account connects for the first time, or a broker name starts reporting a different account number, THEN its Day, Week and Month P&L start at 0 at that moment.
- AC 3. The Week and Month P&L of an account never use a start or a daily snapshot that belongs to another account number.
- AC 4. The opening deposit of an account is never counted as a deposit of the period, whether the backend reads it before or after taking the start of the day.
- AC 5. A deposit or withdrawal made after the account is connected still counts as before (specs 068 and 069).
- AC 6. WHEN a broker name goes back to an account number it reported before THEN the figures continue from that account's own stored starts.
- AC 7. An account whose number does not change keeps its current figures after the deploy.
- AC 8. After the deploy, the FTMO account connected on 17 Dec 2026 shows a Week and Month P&L equal to its result since it was connected.

## Out of scope
- Separating the trades, daily balances or statistics of two accounts that share a broker name.
- Any change to Accounts, Settings or the rest of the frontend.
- Any change to the EA.
