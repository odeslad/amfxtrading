# 092 — Strategies and variants (backend) · Tasks

Each task is one conventional commit; the project builds after every task. Deploy: backend only.

- [x] 1. [db] `strategy_settings`, `strategy_variants`, `engine_account_settings.variantId` and the data migration (old columns kept) · **Verify:** `prisma generate` + migration applied on a local copy, rows checked · **Est:** 1 SP
- [x] 2. [backend] Strategy catalog, store, engine on composed settings and compatible `/engine/settings` · **Verify:** lint + typecheck + test (composition, compat split, engine unchanged) · **Est:** 2 SP
- [ ] 3. [backend] `/strategies` API, `PUT /engine/accounts/:broker`, WS `strategies` · **Verify:** lint + typecheck + test (routes, 409 on delete in use) · **Est:** 1.5 SP
- [ ] 4. [db] Drop the moved columns of `engine_account_settings` · **Verify:** `prisma generate` + build + `prisma migrate diff` empty · **Est:** 0.25 SP
- [ ] 5. [infra] Push the backend and **validate on production**: Engine › Settings shows the same values per account as before; changing From / Target / pairs / pause still works; the engine log keeps trading DEMO's signals; `GET /strategies` lists Day trading with one variant per account · **Verify:** manual (user validation) · **Est:** 0.5 SP
- [ ] 6. [specs] Record Est vs Actual, close and archive · **Verify:** manual · **Est:** 0.1 SP

**Total estimate**: 5.35 SP
