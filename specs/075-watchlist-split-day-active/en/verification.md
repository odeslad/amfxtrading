# 075 — Watchlist: split view, list day and active entry · Verification

| Task | Mechanism | Commands | Result | Evidence | Est / Actual (SP) |
|---|---|---|---|---|---|
| 1 | vitest + build + real candles | `npm test`, `npm run build`, `npm run lint`, `npm run typecheck`, script through the tunnel (04/12) | ✅ | new tests for `parseDay` and `isActive`; 331 tests pass; 04/12 rebuilt 49 pairs (14 on darwinex), GBPNZD Day R 1.99 = the sum of its 074 detail; 6.4 s with four pairs at a time | 2 / 0.75 |
