# 074 — Watchlist signal detail · Verification

| Task | Mechanism | Commands | Result | Evidence | Est / Actual (SP) |
|---|---|---|---|---|---|
| 1 | vitest + build | `npx vitest run src/watchlist`, `npm run build`, `npm run lint`, `npm test` | ✅ | 2 new cases (every signal with stop and MFE times, replay cut at the day end); 318 tests pass | 1.5 / 0.5 |
| 2 | vitest + build + real candles | `npx vitest run src/watchlist`, `npm run build`, `npm run lint`, `npm test`, script through the tunnel (darwinex AUDCAD/USDCAD 03-12, USDJPY 04-12, Sunday 29-11) | ✅ | 2 new cases; 320 tests pass; real days give 5, 3 and 1 signals with stop and MFE times, the Sunday `hasData: false`. Each signal carries its direction (USDCAD flipped from sell to buy that day) | 1.5 / 0.75 |
| 3 | build + lint | `npm run build`, `npx eslint src/features/watchlist` | ✅ (visual check moved to production, task 4, at the user's request) | detail button in rows and cards, panel with selectors, header, Side column, `opened`, mobile cards, empty states, reload on the M5 `candle` message for today | 3 / 1 |
