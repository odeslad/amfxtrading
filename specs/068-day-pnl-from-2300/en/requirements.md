# 068 — Day P&L since 23:00

> Status: **approved**

## Context
Journal › Accounts shows a Day P&L per broker: the trades closed today (broker day) plus the whole floating result of the open positions (spec 064). A position opened on an earlier day brings all its floating result into today, and when it closes, its whole result counts today. The Day P&L must show only what the account has won or lost since 23:00 (Spain time) of the current trading day.

## Affected layers
- db · backend · frontend

## User stories
- As a trader, I want the Day P&L to count only what happened since 23:00, so that positions kept from earlier days do not distort it.

## Acceptance criteria
- AC 1. The trading day starts at 23:00 Spain time (Europe/Madrid, summer and winter) for every account.
- AC 2. WHEN a day starts THEN the first live equity of each account at or after 23:00 is stored once as its start equity and never overwritten that day.
- AC 3. WHEN an `account` message arrives THEN Day P&L = current equity − start equity − deposits + withdrawals since the start, refreshed at the same moment as the Profit (desktop table and mobile cards).
- AC 4. WHEN a position kept from an earlier day is open or closes THEN only its change since the start counts, and closing it makes no jump beyond the closing price and its costs.
- AC 5. WHEN the backend restarts during the day THEN the start equity is kept.
- AC 6. WHEN a broker has no live data at 23:00 THEN its first reading afterwards is the start, and Day P&L counts from it.
- AC 7. WHEN a deposit or withdrawal is made THEN the Day P&L discounts it as soon as the EA reports it (seconds: it writes its history when it changes).
- AC 8. WHEN the change is deployed during a day THEN that day keeps the present calculation; the new one starts at the next 23:00.
- AC 9. WHEN a broker's pipe is not live THEN its row stays inactive and shows no Day P&L, as today. No periodic request is added.

## Out of scope
- History or chart of past days' P&L.
- Stats and the rest of the figures of Accounts.
- Any change to the EA.
