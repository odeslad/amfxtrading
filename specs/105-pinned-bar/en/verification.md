# 105 — Pinned accounts and positions in the header · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | build + lint + vitest + local run | `npm run build`, `npm run lint`, `npx vitest run` | ✅ build, lint, tests · 🕐 local run | Build OK, lint clean, 36 tests passed (pinnedPositions included). `PinnedPositions` renamed to `PinnedBar` inside the header, sidebar block and its CSS removed, pin labels and the chart menu hint say "header". Local run done together with task 2. | 1 | 0.5 |
| 2 | build + lint + vitest | `npm run build`, `npm run lint`, `npx vitest run` | ✅ · 🕐 live check in task 3 | Build OK, lint clean, 41 tests passed (5 new for the account pin store). Account pins in `localStorage` (`accounts.pinned`), pin column in the Accounts desktop table, live profit from `account` messages for pinned brokers only, accounts first in the header linking to `/journal?broker=`; Journal now applies `?broker=` while open too (tab switched during render, query cleared in the effect). The local backend runs with the pipe off, so live profit and pinned items are checked on production in task 3. | 1.5 | 0.75 |
