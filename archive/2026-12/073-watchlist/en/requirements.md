# 073 — Watchlist: pairs ready to trade today

> Status: **closed**

## Context
Every day the trader looks for pairs where the price has pulled back into the H1 trend: the H1 EMA 24 and EMA 48 point one way, the price reaches the zone between them, and on M5 the EMA 12 and EMA 24 still run against the H1 trend. Today the trader finds these pairs by going through the charts one by one. The watchlist shows them in one list, with how far the price is from the H1 EMAs, how close the M5 EMAs are to crossing, and how many entry signals each pair has given today. It replaces the Schemas menu entry: one section, **Watchlist**, with two tabs, Watchlist and Schemas.

## Affected layers
- backend (evaluates every pair; works with no screen open)
- frontend (new section and list)

## Definitions
- **Day**: the agreed trading day, from the broker's 23:00 rollover (the vertical line the chart draws each day) to the next one. Each day starts empty.
- **H1 trend**: bullish when the H1 EMA 24 is above the H1 EMA 48; bearish when below.
- **H1 zone**: the price range between the H1 EMA 24 and the H1 EMA 48.
- **M5 against the trend**: with a bullish H1 trend, M5 EMA 12 below M5 EMA 24; with a bearish one, above.
- **Entry signal**: the M5 EMA 12 crosses the M5 EMA 24 in the direction of the H1 trend (at an M5 candle close).

## User stories
- As a trader, I want a list of the pairs that pulled back into the H1 zone today, so that I know which ones are ready to work.
- As a trader, I want to see the distances to the H1 EMAs and between the M5 EMAs, so that I can judge how close each pair is to an entry.
- As a trader, I want to count the entry signals of each pair, so that I know how many chances it has already given today.

## Acceptance criteria
- AC 1. WHEN, during the day, the price of a pair enters the H1 zone while M5 is against the H1 trend THEN the pair enters the watchlist with that trend's direction (buy for bullish, sell for bearish).
- AC 2. WHEN the price later moves beyond the H1 EMA 48 THEN the pair stays in the watchlist.
- AC 3. WHEN an entry signal happens on a pair in the watchlist THEN the pair stays and its signal counter goes up by 1. After a signal, the next cross in the trend's direction only counts if the price has touched the H1 zone again in between (checked with the user's USDCAD chart of 2026-12-03).
- AC 4. WHEN the H1 EMA 24 and EMA 48 of a pair in the watchlist cross THEN the pair leaves the watchlist.
- AC 5. WHEN a new day starts THEN the watchlist starts empty and the counters at 0.
- AC 6. WHEN the watchlist is shown THEN each row has broker, pair, direction, pips from the current price to the H1 EMA 24 and to the H1 EMA 48, pips between the M5 EMA 12 and EMA 24, whether M5 is against the trend or already in its favour, and the signal counter; the values stay current while the screen is open.
- AC 7. WHEN the watchlist is evaluated THEN it covers every active pair of every broker, always with EMAs (no settings in this spec).
- AC 8. WHEN I open the menu THEN Schemas is replaced by **Watchlist**, a section with two tabs: Watchlist (the list) and Schemas (today's schemas book, unchanged).
- AC 9. WHEN a pair has no candles or no live price THEN it is not evaluated and does not break the list.
- AC 10. WHEN a row is clicked THEN the chart opens on that broker and pair.
- AC 11. WHEN a pair in the watchlist has given a signal THEN an R column shows the current price measured in R from that last signal: entry at the close of the cross candle, 1R down to the stop, the extreme within two candles of the last M5 EMA 12 valley (buy) or peak (sell) before the cross; positive when the price moved in the trade's favour; empty (—) before any signal. It never goes below -1R: once the price reaches the stop it stays at -1R while M5 is still with the trend, and turns empty (—) when M5 turns against it again, until the next signal. Next to it, 1R in pips (entry to stop) and the result in pips (the R times 1R). The R shows 2R or more in green and 1R or more in gold; the signal counter shows 1 in green, 2 in orange and 3 or more in red. An MFE column (in R and in pips, same colours as the R) shows the furthest the price went in the last signal's favour after its candle, frozen once the stop is reached. Added after the first deploy, checked on the user's USDJPY chart of 2026-12-04 (stop 160.730 drawn, 160.733 computed).

## Out of scope
- Sound, push or any notice when a pair enters or gives a signal.
- Settings for the EMA periods, timeframes, brokers or pairs.
- Taking trades from the list.
- History of past days.
