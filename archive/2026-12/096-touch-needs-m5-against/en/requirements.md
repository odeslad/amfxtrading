# 096 — A zone touch counts only with M5 against

> Status: **closed**

## Context
Today the watchlist (spec 073) arms a pair for its next signal when any M5 candle touches the zone between the H1 EMA 24 and 48. A touch while the M5 EMAs already run in the trend's direction also counts. That touch often belongs to the previous move, and it arms a signal hours later. On 2026-12-09 a 70-pip NZDCAD spike at 02:00 touched the zone with the M5 EMAs in favour. It armed a buy at 05:30 that was stopped out. Joining the watchlist already needs the M5 EMAs against; re-arming after a signal does not. The engine trades the same signals.

## Affected layers
- backend

## User stories
- As the operator, I want a zone touch to count only while the M5 EMAs run against the H1 trend, so that a touch from the previous move does not arm a new signal.

## Acceptance criteria
- AC 1. WHEN an M5 candle touches the H1 zone and, at that candle's close, the M5 EMA 12 is on the trend's side of the EMA 24 THEN the touch does not arm the pair.
- AC 2. WHEN an M5 candle touches the H1 zone and, at that candle's close, the M5 EMA 12 is against the trend THEN the touch arms the pair, as today.
- AC 3. WHEN a pair joins the watchlist THEN the same rule applies (the join already requires M5 against; its check uses the same candle).
- AC 4. WHEN the rule changes THEN the live watchlist, the signal detail, the days stored from then on and the engine all use it.
- AC 5. WHEN NZDCAD on Darwinex is replayed for 2026-12-09 THEN the 05:30 signal no longer appears.

## Out of scope
- Recomputing the days already stored. That is part of the configurable-EMAs spec (now 097), which recomputes the watchlist; until then, past days and the stats keep the old rule.
- Expiring a touch after N candles.
