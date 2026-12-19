# 100 — Swing in the desk

> Status: **draft**
> Epic: [strategies](../../../epics/strategies/concept.md), phase 3, candidate spec 5
> Parent: [099-swing-watchlist](../../../archive/2026-12/099-swing-watchlist/en/requirements.md)

## Context
Spec 099 built the Swing backtest on the server: every pair's swing trades, kept up to date on each H1 close and served by `/swing/trades` and `/swing/open`. Swing is still hidden from the desk (`listed: false`). This spec shows it: the strategy selector reaches Swing, with its own watchlist, trade detail, Stats and settings.

A swing trade lasts days, so its watchlist has no trading day: it shows the open trades and the recently closed ones.

## Affected layers
- backend · frontend

## User stories
- As the operator, I want to pick Swing in the desk's strategy selector, so that I can follow it like day trading.
- As the operator, I want the open swing trades with their live R and the recently closed ones, so that I see where the strategy stands.
- As the operator, I want a trade's H1 chart with its entry, stop, TP and exit, so that I can check it.
- As the operator, I want the Swing Stats with the same pieces as day trading, so that I can judge the strategy.
- As the operator, I want to change the swing settings and variants from the desk.

## Acceptance criteria
- AC 1. WHEN the desk loads THEN the strategy selector lists Day trading and Swing; the Swing rules legend shows its own EMAs (D1 and H1) and its two TPs, not the day trading ones.
- AC 2. WHEN Swing is selected THEN the Watchlist tab shows two tables: **Open** (pair, broker, side, D1 case, entry time, entry price, stop, TP, R now, MFE, days open), with R and MFE pushed live over the WebSocket like the day trading watchlist; and **Closed** in the last 3 months, 50 per page (pair, broker, side, D1 case, entry, exit time, exit reason stop / TP / EMA, R, MFE), newest first.
- AC 3. WHEN Swing is selected THEN the tables keep only the pairs of the chosen variant and the broker filter; a total R per table sits in the tab bar. There is no day picker.
- AC 4. WHEN a swing trade is clicked THEN a detail panel shows its H1 chart around the trade with the strategy's H1 EMAs, the entry, stop and TP levels, and the exit when closed.
- AC 5. WHEN the Stats tab is open with Swing THEN it shows the same tiles and charts as day trading (totals, R per day, R per pair) over closed swing trades, each counted on the day it closed, with the range, broker and variant filters.
- AC 6. WHEN the strategy settings panel opens with Swing THEN it shows the D1 and H1 EMAs, the strong and normal TPs and the spread filter; no pause, no M5 EMAs, no counter-trend TPs. Saving recomputes the swing trades (spec 099), and the watchlist reloads when it ends.
- AC 7. WHEN the variants panel opens with Swing THEN a variant has a name and pairs only (no From).
- AC 8. WHEN Day trading is selected THEN everything works as before.

## Out of scope
- The engine trading Swing (spec 103).
- The watchlist store bug that drops the signals of a pair leaving the list before the close (spec 102).
