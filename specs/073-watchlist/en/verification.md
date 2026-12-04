# 073 — Watchlist · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est / Actual |
|---|---|---|---|---|---|
| 1 | vitest + CI checks | `npx vitest run src/watchlist` · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ | 9 tests pass: live EMA step, trend / side / zone helpers, bullish entry with 2 signals, price past the EMA 48 keeps the pair, a touch with M5 in favour is ignored, bearish entry, H1 flip drops the pair, candles before the day do not count, too few candles give nothing. Rules checked against the user's USDCAD chart of 2026-12-03 (arrows at ~00:40, ~06:30, ~10:25 match the plain cross rule; no filter needed); a run on real candles follows in task 2 | 2.5 / 0.75 |
