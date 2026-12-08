# 088 — Collapsible candle sync · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/shared/ui/Section src/dev` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; `collapsible` / `open` / `onToggle` / `summary`, actions outside the toggle button; demo in `/dev/ui` | 0.5 | 0.25 |
| 2 | lint + build + vitest | `eslint src/features/settings` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; open brokers in `settings.dataSync.open`; summary per timeframe + last sync, progress bar while running; Sync selected only while open | 1 | 0.5 |
| 3 | manual (user validation) | push `bbdf398`, frontend deploy | ✅ user: "perfecto" | 0.25 | 0.1 |
| 4 | manual | close and archive | ✅ | 0.1 | 0.1 |

**Total**: Est 1.85 SP · Actual 0.95 SP. Calibration: a collapsible variant of an existing shared component is about half a point.
