# 088 — Collapsible candle sync · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/shared/ui/Section src/dev` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; `collapsible` / `open` / `onToggle` / `summary`, actions outside the toggle button; demo in `/dev/ui` | 0.5 | 0.25 |
| 2 | lint + build + vitest | `eslint src/features/settings` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; open brokers in `settings.dataSync.open`; summary per timeframe + last sync, progress bar while running; Sync selected only while open | 1 | 0.5 |
