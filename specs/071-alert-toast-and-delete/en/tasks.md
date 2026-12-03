# 071 — Alerts: on-screen notice and delete with Del · Tasks

Each task is one conventional commit. The project must build after every task. Frontend only: no backend deploy.

- [x] 1. [frontend] `lib/alertNotices.ts` + `shared/ui/AlertNotices` (in the `/dev/ui` catalogue); AppLayout adds a notice on `alert` / `ema_alert` on desktop; View opens `/chart?…` and ChartPage applies URL parameters that change while open · **Verify:** `npm run build` + `/dev/ui` against the mockup · **Est:** 2 SP
- [x] 2. [frontend] Del / Backspace deletes the selected alert (not on a locked chart, not inside an input) with "Alert deleted"; selecting a drawing clears the selected alert · **Verify:** `npm run build` · **Est:** 1 SP
- [ ] 3. [infra] Push `master` (frontend) and **validate on production**: a fired price alert and a fired cross alert show their notice on any screen on desktop, stay until closed, View opens their chart (also from the chart itself); no notice on mobile; Del deletes the selected alert with "Alert deleted"; with an alert selected, clicking a drawing and pressing Del deletes only the drawing; a locked chart deletes nothing · **Verify:** manual (user validation) · **Est:** 0.5 SP
- [ ] 4. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 3.75 SP
