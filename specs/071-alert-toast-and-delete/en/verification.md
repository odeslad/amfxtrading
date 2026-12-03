# 071 — Alerts: on-screen notice and delete with Del · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est / Actual |
|---|---|---|---|---|---|
| 1 | build + /dev/ui | `npx eslint` (alertNotices, AlertNotices, AppLayout, ChartPage, UiCatalogPage) · `npm run build` | ✅ build · 🕐 visual (task 3) | Lint clean, build OK. Store on `useSyncExternalStore`; ChartPage applies a changed link during render (no setState in an effect) and then clears the URL. Notice in the `/dev/ui` catalogue (button Alert notice) | 2 / 0.75 |
