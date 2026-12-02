# 070 — Quick orders: stop loss from the chart click · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est / Actual |
|---|---|---|---|---|---|
| 1 | vitest + lint + typecheck + build | `npx vitest run src/routes/quick-orders.test.ts` · `npm run lint` · `tsc` (src + tests) · `npm run build` | ✅ | 6/6; the two "needs a stop loss" cases moved from rejected to accepted | 0.5 / 0.25 |
