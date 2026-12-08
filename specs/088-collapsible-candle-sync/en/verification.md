# 088 — Collapsible candle sync · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/shared/ui/Section src/dev` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; `collapsible` / `open` / `onToggle` / `summary`, actions outside the toggle button; demo in `/dev/ui` | 0.5 | 0.25 |
