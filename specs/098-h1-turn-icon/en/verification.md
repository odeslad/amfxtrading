# 098 — H1 turn icon on the watchlist row · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | vitest + lint + build | `npm run lint`, `npm run build`, `npx vitest run` | ✅ | 36 tests pass (2 new for `turnedFrom`), lint clean, build ok. The icon is the plain gold glyph ↻ agreed on the mockup instead of a boxed one. No change to `WatchlistPage`: the variant row already keeps every day signal. | 1 | 0.5 |
