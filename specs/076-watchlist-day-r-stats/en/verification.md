# 076 — Watchlist: Day R stats · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1. [db] Migration and models | generate + build + diff against production | `npx prisma generate` · `npm run build` · `npm run typecheck` · `prisma migrate diff --from-schema-datasource` (production through the tunnel) | ✅ pass | Build and typecheck clean; the diff against production lists only the 3 new tables, their indexes and foreign keys. `from_hour`/`target` became non-null with defaults (23, 0 = Off) instead of nullable; design updated. | 1 SP | 0.5 SP |
