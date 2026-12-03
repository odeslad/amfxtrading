# 070 — Quick orders: stop loss from the chart click

> Status: **closed**

## Context
Quick orders (spec 054) open from the chart's context menu with one saved configuration: size, stop loss in pips, take profit and an optional mirror preset. When the size depends on risk (the configuration's own Risk % or a preset broker in Risk %), the lots come from the distance to the stop loss, so today the stop loss is a fixed number of pips set in Settings. The operator wants to place that stop loss where they click on the chart instead.

## Affected layers
- backend (the saved configuration no longer requires a stop loss in pips for Risk %)
- frontend

## User stories
- As an operator, I want the price I right-click to be the stop loss of a risk-sized quick order, so that the risk is measured from the level I chose on the chart.
- As an operator, I want the menu to offer only the side that fits that stop loss, so that I cannot send an order the broker would reject.

## Acceptance criteria
- AC 1. A quick order is in **SL-from-click mode** WHEN its configuration sizes by Risk % OR its mirror preset has at least one enabled broker in Risk %.
- AC 2. WHEN in SL-from-click mode THEN the context menu offers only a market quick order, with the clicked price as its stop loss for every broker of the order (fixed-lot brokers included); the quick pending orders (Quick buy/sell at) are not offered.
- AC 3. WHEN the clicked price is below the bid THEN only Quick buy is offered; WHEN above the ask THEN only Quick sell; WHEN inside the spread THEN no quick order is offered.
- AC 4. The menu item shows the stop loss and its distance in pips (e.g. `Quick buy · SL 1.08420 · 18.5 pips`).
- AC 5. The take profit keeps the configured mode: a ratio (R) is measured from the clicked stop loss; pips from the entry; none = no take profit.
- AC 6. The confirmation shows the entry, the clicked stop loss, the take profit and the lots per broker before sending, as today; the backend computes risk lots with the same rules as New Trade.
- AC 7. In Settings › Trading › Quick orders, WHEN the configuration is in SL-from-click mode THEN the stop-loss-in-pips field is disabled, keeps its stored value and shows the note "SL from the chart click (Risk %)"; Save no longer asks for it in that mode.
- AC 8. WHEN not in SL-from-click mode THEN quick orders behave as today (market and pending, stop loss in pips).

## Out of scope
- Changing New Trade or the risk sizing rules of the backend.
- A stop loss from the click for fixed-lot configurations.
