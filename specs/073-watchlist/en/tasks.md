# 073 — Watchlist · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend → frontend.

- [x] 1. [backend] `watchlist-rules.ts` (pure): live EMA step, H1 trend, zone overlap, M5 against / cross, and the day replay from M5 + H1 candles (entry, signals, exit) · **Verify:** vitest (bullish and bearish days, price past the EMA 48, several signals, H1 flip, new day empty, too few candles) + `npm run lint` / `typecheck` / `build` · **Est:** 2.5 SP
- [ ] 2. [backend] `watchlist.ts`: rebuild every pair at startup and per pair at each M5 close (staggered), live entry on ticks, snapshot with distances; `GET /watchlist`; WS `watchlist` every 1 s when it changes; wiring in `index.ts` behind `features.alerts` · **Verify:** vitest (snapshot and broadcast) + lint / typecheck / test / build + run locally against the DB tunnel with flags on, read `GET /watchlist` · **Est:** 2.5 SP
- [ ] 3. [frontend] `WatchlistPage` (Tabs Watchlist | Schemas), `/watchlist` route with `/schemas` redirect, menu entry; `useWatchlist` (REST + WS + resync); `WatchlistTable` (sort, badges, empty state, cards on mobile, row opens the chart on M5) · **Verify:** `npm run build` + check against the mockup in local · **Est:** 2.5 SP
- [ ] 4. [infra] Push `master` (backend first, alone; frontend when the user asks) and **validate on production**: the list fills during the day with the right pairs and side, distances move live, signals count on M5 crosses, a pair leaves when the H1 EMAs cross, the list is empty after 23:00, the list survives a backend restart, the Schemas tab works as before, `/schemas` redirects, desktop and mobile · **Verify:** manual (user validation) · **Est:** 1 SP
- [ ] 5. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 8.75 SP
