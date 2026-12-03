# 070 — Quick orders: stop loss from the chart click · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est / Actual |
|---|---|---|---|---|---|
| 1 | vitest + lint + typecheck + build | `npx vitest run src/routes/quick-orders.test.ts` · `npm run lint` · `tsc` (src + tests) · `npm run build` | ✅ | 6/6; the two "needs a stop loss" cases moved from rejected to accepted | 0.5 / 0.25 |
| 2 | build | `npx eslint` (lib/quickOrders, settings) · `npm run build` | ✅ | Lint clean, build OK. The frontend has no test runner, so the plan math (SL from the click, side check, pips, TP in R) is checked by hand in task 4. Settings callers pass the saved presets to `quickOrdersError` | 1.5 / 0.75 |
| 3 | build + local check | `npx eslint` (chartMenu, ChartSlot, QuickOrdersSection) · `npm run build` | ✅ build · ✅ visual (task 4) | Lint clean, build OK. Menu and Settings follow the mockup; checked against live prices in task 4 | 2 / 0.5 |
| 4 | manual (user validation) | push `master`: backend alone (`af506f9`, deploy green), then frontend (`8138e6c`) | ✅ | The user validated on production: a right click above the price with the "Coberturas" preset in Risk % opened Quick sell at market with the clicked SL (78.8 pips) and the TP in R measured from it | 0.75 / 0.25 |
| 5 | manual | close and archive | ✅ | — | 0.25 / 0.25 |

**Total**: Est 5 SP · Actual 2 SP. Calibration: a change that reuses the existing plan and confirm flow costs well under half the estimate.
