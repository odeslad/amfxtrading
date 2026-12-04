# 071 — Alerts: on-screen notice and delete with Del · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est / Actual |
|---|---|---|---|---|---|
| 1 | build + /dev/ui | `npx eslint` (alertNotices, AlertNotices, AppLayout, ChartPage, UiCatalogPage) · `npm run build` | ✅ build · ✅ production (task 3) | Lint clean, build OK. Store on `useSyncExternalStore`; ChartPage applies a changed link during render (no setState in an effect) and then clears the URL. Notice in the `/dev/ui` catalogue (button Alert notice) | 2 / 0.75 |
| 2 | build | `npx eslint` (ChartSlot, LightweightChart) · `npm run build` | ✅ build · ✅ production (task 3) | Lint clean, build OK. Del/Backspace outside inputs deletes the selected alert (not when locked) with "Alert deleted"; a selected drawing now releases the selected alert through `setOnSelectionChange`, so one key never deletes both | 1 / 0.5 |
| 3 | manual | push `master` (frontend) | ✅ | Validated by the user on production: notices with Close/View on desktop, none on mobile, Del deletes the selected alert, a drawing selection releases the alert, locked chart deletes nothing | 0.5 / 0.5 |
| 4 | manual | close + archive | ✅ | Est vs Actual recorded, status closed, moved to `archive/2026-12/` | 0.25 / 0.25 |

**Total**: Est 3.75 SP · Actual 2 SP. Calibration: small frontend features on existing pieces (WS messages, selection, Toaster) land at about half the estimate.

**Deviations**: three overlay fixes outside the tasks, found while validating (alert labels blurry, then hidden): `8c1f3c2` overlay drawn at the screen's pixel ratio, `e5b0068` labels placed in CSS pixels, `22ed2e6` overlay kept at the chart's CSS size. Also `572ccbe`: entry groups and visibility reload after a WS reconnect (star missing on desktop), unrelated to this spec.
