# 070 — Quick orders: stop loss from the chart click · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est / Actual |
|---|---|---|---|---|---|
| 1 | vitest + lint + typecheck + build | `npx vitest run src/routes/quick-orders.test.ts` · `npm run lint` · `tsc` (src + tests) · `npm run build` | ✅ | 6/6; the two "needs a stop loss" cases moved from rejected to accepted | 0.5 / 0.25 |
| 2 | build | `npx eslint` (lib/quickOrders, settings) · `npm run build` | ✅ | Lint clean, build OK. The frontend has no test runner, so the plan math (SL from the click, side check, pips, TP in R) is checked by hand in task 4. Settings callers pass the saved presets to `quickOrdersError` | 1.5 / 0.75 |
| 3 | build + local check | `npx eslint` (chartMenu, ChartSlot, QuickOrdersSection) · `npm run build` | 🕐 | Lint clean, build OK. Menu and Settings follow the mockup; the real check against live prices is in task 4 | 2 / 0.5 |
