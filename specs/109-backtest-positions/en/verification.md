# 109 — Backtest positions and notebook · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | build + lint + typecheck + vitest | `npm run build`, `npm run lint`, `npm run typecheck`, `npm test` | ✅ | Build OK, lint clean, typecheck OK, 486 tests passed (7 new in `spreads.test.ts`: average, ticks older than 10 minutes left out, `null` without ticks, brokers and pairs kept apart, unusable ticks ignored, at most 10 minutes kept). `store/spreads.ts` keeps one sum per minute and pair; `index.ts` feeds it next to `setTick`; `GET /symbols/spread?broker=&symbol=` answers `{ spread }` in price units or `null`, `400` without broker or symbol; documented in `docs/architecture.md`. The route with live ticks is checked on production in task 8. | 1 | 0.5 |
