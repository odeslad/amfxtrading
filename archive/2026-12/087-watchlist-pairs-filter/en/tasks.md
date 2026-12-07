# 087 — Watchlist pairs filter · Tasks

Each task is one conventional commit. Frontend only.

- [x] 1. [frontend] Move the engine pairs chips to `shared/ui/PairPicker` (and `/dev/ui`); Engine › Settings uses it unchanged · **Verify:** lint + build + vitest · **Est:** 0.5 SP
- [x] 2. [frontend] Pairs filter in the watchlist: control, panel per broker, filtered rows and Total R, kept on the device · **Verify:** lint + build + vitest + local check against the production DB · **Est:** 1.5 SP
- [x] 3. [frontend] Same Pairs filter in Watchlist › Stats, shared choice · **Verify:** lint + build + vitest · **Est:** 0.5 SP
- [x] 4. [infra] Push the frontend and **validate on production**: turn pairs off in Watchlist, see "N/M", rows and Total R change, reload keeps it, Broker = one broker shows only its block, mobile panel; Stats charts follow the same choice; Engine › Settings Pairs still works · **Verify:** manual (user validation) · **Est:** 0.25 SP
- [x] 5. [specs] Record Est vs Actual, close and archive · **Verify:** manual · **Est:** 0.1 SP

**Total estimate**: 2.85 SP
