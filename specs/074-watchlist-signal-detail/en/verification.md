# 074 — Watchlist signal detail · Verification

| Task | Mechanism | Commands | Result | Evidence | Est / Actual (SP) |
|---|---|---|---|---|---|
| 1 | vitest + build | `npx vitest run src/watchlist`, `npm run build`, `npm run lint`, `npm test` | ✅ | 2 new cases (every signal with stop and MFE times, replay cut at the day end); 318 tests pass | 1.5 / 0.5 |
