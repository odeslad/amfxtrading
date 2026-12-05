# 074 — Watchlist signal detail · Verification

| Task | Mechanism | Commands | Result | Evidence | Est / Actual (SP) |
|---|---|---|---|---|---|
| 1 | vitest + build | `npx vitest run src/watchlist`, `npm run build`, `npm run lint`, `npm test` | ✅ | 2 new cases (every signal with stop and MFE times, replay cut at the day end); 318 tests pass | 1.5 / 0.5 |
| 2 | vitest + build + real candles | `npx vitest run src/watchlist`, `npm run build`, `npm run lint`, `npm test`, script through the tunnel (darwinex AUDCAD/USDCAD 03-12, USDJPY 04-12, Sunday 29-11) | ✅ | 2 new cases; 320 tests pass; real days give 5, 3 and 1 signals with stop and MFE times, the Sunday `hasData: false`. Each signal carries its direction (USDCAD flipped from sell to buy that day) | 1.5 / 0.75 |
| 3 | build + lint | `npm run build`, `npx eslint src/features/watchlist` | ✅ (visual check moved to production, task 4, at the user's request) | detail button in rows and cards, panel with selectors, header, Side column, `opened`, mobile cards, empty states, reload on the M5 `candle` message for today | 3 / 1 |
| 4 | manual (user, production) | push backend → frontend | ✅ | user validated the detail, Exit, Risk, Day R, Target, Total, From and the stopped result on production (04–05/12) | 0.5 / 0.5 |
| 5 | manual | close + archive | ✅ | Est vs Actual recorded, status closed, moved to `archive/2026-12/` | 0.25 / 0.25 |

## Adjustments agreed during validation
- `fix(backend)` `deecfcd`: today's candles loaded with no end date (an out-of-range date had emptied the live list).
- `fix(backend)` `073ff52`: the detail day was rejected (a lost `\d` in the check); now covered by a route test.
- `fix(frontend)` `aa10ef5`: the detail shows why it did not load instead of loading forever.
- `3792d06`: Exit column (`stop`, `next`, `23:00`, `opened`) and "1R" renamed "Risk".
- `a43383d` + `7fe2178`: Day R per pair (stop -1R, replaced signal at the next entry, last one live).
- `2f59eb4` + `de46b8b`: Target selector (Off, 1–5R) applied to Day R and the detail result.
- `132e664` + `65f3dcb`: Exit `target HH:MM` and a Total of the Day R.
- `17288cb` + `a029ccb`: From hour; only signals from that hour count, tracking still from 23:00.
- `50fe751`: a stopped signal shows -1R in the detail even with M5 against again.
- Pending, to spec 075: split view, list day selector, active entry mark. Closing 073 still waits for the 23:00 rollover check (Sunday/Monday).

**Total**: Est 6.75 SP · Actual 6 SP (3.25 for the planned tasks, ~2.75 for the adjustments above). Calibration: the planned work again took about half; the validation round added nearly as much again, with two bugs that unit tests did not catch (Prisma date range, a regex) — route tests and a real-data run before each push would have caught them.
