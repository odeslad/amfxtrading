# 069 — Week and Month P&L, and Accounts columns

> Status: **closed**

## Context
Journal › Accounts shows a Day P&L per account measured from the equity at the start of the trading day, 23:00 Spain time ([spec 068](../../../archive/2026-12/068-day-pnl-from-2300/en/requirements.md)). The trader also wants the result of the current week and month measured the same way. With two more figures the table gets crowded, so the columns of Accounts become configurable in Settings.

## Affected layers
- db · backend · frontend

## User stories
- As a trader, I want a Week P&L and a Month P&L per account, so that I see how the week and the month are going without adding up days.
- As a trader, I want to choose which columns Accounts shows, so that the table only has what I use.

## Acceptance criteria
- AC 1. The week starts with the trading day of Monday (Sunday 23:00 Spain time) and the month with the trading day of its first day (23:00 of the last day of the previous month).
- AC 2. Week P&L = current equity − equity at the start of the week − deposits + withdrawals since then; Month P&L the same with the start of the month. Both refresh at the same moment as the Day P&L.
- AC 3. The start of a week or month is the stored start of its first trading day (spec 068). WHEN the account had no live data then THEN it is the first start stored afterwards within that week or month.
- AC 4. WHEN the current week or month began before spec 068 stored any start THEN its start is the equity of the account's daily snapshot (`balances`) of the day before, so the figure appears at once. The figure may differ slightly from an exact 23:00 start this week and this month only.
- AC 5. WHEN there is no start at all for the period THEN the figure shows "—".
- AC 6. WHEN a broker's pipe is not live THEN Week and Month P&L show "—", like the Day P&L.
- AC 7. Accounts shows Week P&L and Month P&L in the desktop table and in the mobile cards, coloured like the Day P&L, and sortable in the table.
- AC 8. Settings › Display has an Accounts columns list where each column can be turned on or off; at least one column stays on. The choice is stored on the server and is the same on every device.
- AC 9. WHEN a column is off THEN it is hidden in the desktop table and its field is hidden in the mobile cards.
- AC 10. By default every column is on, so nothing changes until the trader turns one off.

## Out of scope
- History or chart of past weeks and months.
- Column order and widths.
- Columns of the other Journal tabs.
- Any change to the EA.
