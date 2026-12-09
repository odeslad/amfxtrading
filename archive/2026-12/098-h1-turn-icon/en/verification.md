# 098 — H1 turn icon on the watchlist row · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | vitest + lint + build | `npm run lint`, `npm run build`, `npx vitest run` | ✅ | 36 tests pass (2 new for `turnedFrom`), lint clean, build ok. The icon is the plain gold glyph ↻ agreed on the mockup instead of a boxed one. No change to `WatchlistPage`: the variant row already keeps every day signal. | 1 | 0.5 |
| 2 | manual (user) | push `9b3e9c5`, bundle `index-Dy9va0su.js` | ✅ | The user confirmed the icon on AUDUSD Darwinex 2026-12-09 in production. | 0.25 | 0.25 |
| 3 | manual | close and archive | ✅ | — | 0.25 | 0.25 |

**Total**: Est 1.5 SP · Actual 1 SP. Calibration: a frontend-only mark from data the row already carries is half a point.
