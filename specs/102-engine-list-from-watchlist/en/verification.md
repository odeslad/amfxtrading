# 102 — The engine's "list" is the watchlist · Verification

| Task | Mechanism | Commands | Result | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | vitest + build | `npx vitest run`, `npm run build`, `npm run typecheck`, `npm run lint` | ✅ | 496 tests pass (1 new: a buy signal whose pair leaves the list at 04:00 is stopped at the 06:00 candle that reaches its stop; before the change it stayed open). The existing cases of the rules, the store and the engine pass unchanged. Build, typecheck and lint clean. | 1.5 | 0.75 |
