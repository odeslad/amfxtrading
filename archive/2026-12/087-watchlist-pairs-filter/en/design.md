# 087 — Watchlist pairs filter · Design

## Approach
Frontend only. The pairs turned off live on the device, per broker, like the other watchlist filters: `useLocalStorage('watchlist.pairsOff', {})` holding `Record<broker, string[]>`. The rows are filtered after the broker and visibility filters, before `rowFrom`, so Total R follows.

## Changes
- **`shared/ui/PairPicker`** (new): the chips with the "N of M on" count and All / None, moved from `features/engine/EnginePairs.tsx` (spec 086). Props: `pairs`, `pairsOff`, `onChange`, optional `title` (the broker name in the bar). Exported from `shared/ui` and shown in `/dev/ui`. `EnginePairs` is replaced by it; Engine › Settings looks and works the same.
- **`features/watchlist/WatchlistPairsFilter.tsx`** (new): the **Pairs** control in the filter bar (`Button` sm outlined, "All" or "16/21", orange while any pair is off) and the `FilterPanel` titled Pairs with one `PairPicker` per broker shown (only the chosen one when Broker isn't All). Reset turns every pair of the shown brokers back on. Pairs of a broker = `useVisibility().activeSymbols[broker]`.
- **`WatchlistPage.tsx`**: holds `pairsOff`, filters the rows (`!pairsOff[row.broker]?.includes(row.symbol)`), renders the control next to Broker. On mobile the filter bar wraps.
- **Stats tab** (added after task 2): `WatchlistStats` shows the same `WatchlistPairsFilter` next to Broker with the same stored choice; the signals of the pairs off are dropped before `dayTotals` / `pairTotals`. The filter helpers live in `features/watchlist/pairsFilter.ts`.
- No backend, db or WS change. The signal detail is untouched.

## Data flow
Device storage → `WatchlistPage` → rows filtered → table and Total R.

## Risks
- Symbol case differs between brokers (Darwinex lowercase): compare with `sameSymbol`.
- A pair turned off and later deactivated in Visibility stays in storage; harmless, it simply never matches.

## Mockup
https://claude.ai/artifact/MVdjpwMkvW4uLQshFMDmJf — approved. Artboards: 1 desktop filter bar with pairs off · 2 desktop Pairs panel (one block per broker) · 3 mobile filters and full-width panel.
