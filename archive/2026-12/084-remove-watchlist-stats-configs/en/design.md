# 084 — Remove the watchlist stats configs · Design

- frontend: delete `StatsConfigBar.tsx` and `useStatsConfigs.ts`; `WatchlistStats` keeps its filters as plain state (no `configId`, no `edit` wrapper) and loses the config bar and its divider; unused CSS goes.
- backend: delete `listConfigs`, `parseConfigs`, `replaceConfigs`, `StatsConfigInput` and their tests; drop the two routes from `routes/watchlist.ts`.
- db: drop the `WatchlistStatsConfig` model and the `User` relation; hand-written migration `DROP TABLE "watchlist_stats_configs"`.
- Deploy: frontend first (stops calling the routes), then backend with the migration.
- No mockup: only removes a control from the existing screen.
