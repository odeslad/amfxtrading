# 075 — Watchlist: split view, list day and active entry · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend → frontend.

- [x] 1. [backend] `active` flag on today's rows and `GET /watchlist?day` rebuilding a past day's list (route test for the day parser, unit tests for `active`) · **Verify:** vitest + `npm run build` + lint + typecheck + a past day through the tunnel (pairs and Day R match the 074 detail) · **Est:** 2 SP
- [x] 2. [frontend] Day selector, past-day list (REST only), detail opened on the list's day, split view on desktop with separate scrolls, blinking active-entry dot · **Verify:** `npm run build` + lint · **Est:** 3 SP
- [ ] 3. [infra] Push `master` (backend first, then frontend) and **validate on production**: open a detail (split 2/3 · 1/3, two scrolls), close it; pick 03/12 in the list (values at the close, no live, no dot), open a detail from it (03/12); From/Target/Total on a past day; the dot on a pair right after a signal (Monday); mobile one scroll · **Verify:** manual (user validation) · **Est:** 0.5 SP
- [ ] 4. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 5.75 SP
