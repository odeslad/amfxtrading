# 105 — Pinned accounts and positions in the header · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | build + lint + vitest + local run | `npm run build`, `npm run lint`, `npx vitest run` | ✅ build, lint, tests · 🕐 local run | Build OK, lint clean, 36 tests passed (pinnedPositions included). `PinnedPositions` renamed to `PinnedBar` inside the header, sidebar block and its CSS removed, pin labels and the chart menu hint say "header". Local run done together with task 2. | 1 | 0.5 |
