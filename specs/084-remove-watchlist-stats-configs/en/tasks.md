# 084 — Remove the watchlist stats configs · Tasks

Each task is one conventional commit. Deploy order: frontend → backend (with the migration).

- [x] 1. [frontend] Remove the config bar from Watchlist › Stats · **Verify:** lint + build + vitest · **Est:** 0.5 SP
- [x] 2. [backend] Remove the stats-configs routes and code · **Verify:** vitest + lint + typecheck + build · **Est:** 0.25 SP
- [x] 3. [db] Drop `watchlist_stats_configs` · **Verify:** `prisma generate` + build + `prisma migrate diff` against production shows only the drop · **Est:** 0.25 SP
- [ ] 4. [infra] Push (frontend, then backend) and **validate on production**: Watchlist › Stats has no Config bar and its filters work · **Verify:** manual (user validation) · **Est:** 0.1 SP
- [ ] 5. [specs] Record Est vs Actual, close and archive under `archive/2026-12/` · **Verify:** manual · **Est:** 0.1 SP

**Total estimate**: 1.2 SP
