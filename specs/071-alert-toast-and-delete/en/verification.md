# 071 — Alerts: on-screen notice and delete with Del · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est / Actual |
|---|---|---|---|---|---|
| 1 | build + /dev/ui | `npx eslint` (alertNotices, AlertNotices, AppLayout, ChartPage, UiCatalogPage) · `npm run build` | ✅ build · 🕐 visual (task 3) | Lint clean, build OK. Store on `useSyncExternalStore`; ChartPage applies a changed link during render (no setState in an effect) and then clears the URL. Notice in the `/dev/ui` catalogue (button Alert notice) | 2 / 0.75 |
| 2 | build | `npx eslint` (ChartSlot, LightweightChart) · `npm run build` | ✅ build · 🕐 manual (task 3) | Lint clean, build OK. Del/Backspace outside inputs deletes the selected alert (not when locked) with "Alert deleted"; a selected drawing now releases the selected alert through `setOnSelectionChange`, so one key never deletes both | 1 / 0.5 |
