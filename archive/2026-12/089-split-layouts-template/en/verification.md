# 089 — Split layouts show the MA template · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint` (chart panel, ChartPage, settings) · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; Settings column with name + source tag (`templateFor` / `sourceOf`), chart panel adds the name per side (`templateFor` passed from `ChartPage`, stable) | 1 | 0.25 |
| 2 | manual (user validation) | push `99cf7a1`, frontend deploy | ✅ user: "correcto" | 0.25 | 0.1 |
| 3 | manual | close and archive | ✅ | 0.1 | 0.1 |

**Total**: Est 1.35 SP · Actual 0.45 SP. Calibration: read-only display reusing an existing hook is a quarter point.
