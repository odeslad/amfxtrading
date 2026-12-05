# 076 — Watchlist: Day R stats · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: db + backend (the fill runs on start) → frontend.

- [x] 1. [db] Migration and Prisma models `WatchlistDay`, `WatchlistDaySignal`, `WatchlistStatsConfig` · **Verify:** `prisma generate` + `npm run build`; `prisma migrate diff` against production shows only these tables · **Est:** 1 SP
- [x] 2. [backend] `watchlist-store.ts`: `storeDay`, `fillMissingDays` on start and at day close (skipped with `FEATURE_WS_BROADCAST=false`) · **Verify:** vitest (stored signals equal `getWatchlistOfDay`, a day without signals is still marked stored, missing days found oldest first) + real-data check on one past day through the tunnel: stored Day R equals the list's · **Est:** 3 SP
- [x] 3. [backend] `GET /watchlist/stats` and `GET`/`PUT /watchlist/stats-configs` · **Verify:** route tests (400 on a bad range, only the user's configs, PUT replaces the list) + lint + typecheck + build · **Est:** 2 SP
- [x] 4. [frontend] `statsMath.ts` + `useWatchlistStats` + `useStatsConfigs` · **Verify:** unit tests of `statsMath` (From, Target, per day, per pair, summary, days with no data) + `npm run build` · **Est:** 2 SP
- [ ] 5. [frontend] Stats tab: filters and configs, summary, By day / By pair charts, mobile bottom sheet, as in the mockup · **Verify:** `npm run build` + eslint + local check against the backend on port 3001 · **Est:** 4 SP
- [ ] 6. [infra] Push backend first (check the fill in the pm2 log), then the frontend when the user asks; **validate on production**: Watchlist › Stats, last 30 days, Darwinex, From 23:00, Target Off — one day's bar equals that day's Total in the list; switch Target and From and see the bars change; By pair sorted; save, rename and delete a config; mobile layout · **Verify:** manual (user validation) · **Est:** 1 SP
- [ ] 7. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 13.25 SP
