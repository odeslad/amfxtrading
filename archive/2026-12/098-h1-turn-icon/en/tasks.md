# 098 — H1 turn icon on the watchlist row · Tasks

Each task is one conventional commit. Deploy order: frontend only.

- [x] 1. [frontend] `turnedFrom` and the turn icon on the row and the card, as the mockup · **Verify:** vitest (`turnedFrom`) + lint + build · **Est:** 1 SP
- [x] 2. [infra] Push `master` (frontend deploy) and validate in production: AUDUSD Darwinex 2026-12-09 shows the icon with "earlier signals were SELL"; rows without a turn show none · **Verify:** manual (user validation) · **Est:** 0.25 SP
- [x] 3. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 1.5 SP
