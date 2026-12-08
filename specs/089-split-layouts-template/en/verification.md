# 089 — Split layouts show the MA template · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint` (chart panel, ChartPage, settings) · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; Settings column with name + source tag (`templateFor` / `sourceOf`), chart panel adds the name per side (`templateFor` passed from `ChartPage`, stable) | 1 | 0.25 |
