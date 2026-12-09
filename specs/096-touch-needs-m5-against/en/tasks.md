# 096 — A zone touch counts only with M5 against · Tasks

Each task is one conventional commit. Deploy order: backend only.

- [ ] 1. [backend] Re-arm only on a touch with M5 against, plus tests · **Verify:** vitest + build + local replay of NZDCAD Darwinex 2026-12-09 (no 05:30 signal) · **Est:** 1 SP
- [ ] 2. [infra] Push `master` (backend deploy) and validate in production: the NZDCAD Darwinex signal detail for 2026-12-09 no longer shows the 05:30 signal, and the next live signals arm only after a touch with M5 against · **Verify:** manual (user validation) · **Est:** 0.25 SP
- [ ] 3. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 1.5 SP
