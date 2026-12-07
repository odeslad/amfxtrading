# 085 — Engine mark: managed or released · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | vitest + lint + typecheck + build | `npm run lint` · `npm run typecheck` · `npm run build` · `npm test` | ✅ clean; 390 tests pass (AC 9 test now checks `isEngineManaged` before and after a change by hand) | 1 | 0.5 |
| 2 | lint + build + vitest | `eslint` (journal, EngineMark) · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; rounded gear (option A) chosen by the user | 1 | 0.5 |
| 3 | manual (user validation) | push `2631a8f` (backend), then `b08cccd` (frontend); `/health` up, bundle `index-BmJAj0VA.js` served | ✅ user confirmed: blue rounded gear when managed, grey after a change by hand | 0.25 | 0.25 |
| 4 | manual | close and archive | ✅ | 0.1 | 0.1 |

**Total**: Est 2.35 SP · Actual 1.35 SP. A one-field addition across layers took about half its estimate.
