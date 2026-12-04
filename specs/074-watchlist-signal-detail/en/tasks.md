# 074 — Watchlist signal detail · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend → frontend.

- [ ] 1. [backend] `replayDay` keeps every signal of the day (`SignalRecord`: cross, entry, stop, stopped at, MFE and its time) and accepts a `dayEnd`; the live watchlist unchanged · **Verify:** vitest (new cases: several signals, stop time, MFE time, previous signal frozen by a new one, open signal) + `npm run build` · **Est:** 1.5 SP
- [ ] 2. [backend] `GET /watchlist/detail?broker&symbol&day` (`getSignalDetail`: joined, signals with R and pips, open flag, `hasData`; 400 on bad parameters) · **Verify:** vitest + `npm run build` + check against real candles of a past day through the tunnel · **Est:** 1.5 SP
- [ ] 3. [frontend] Detail button in the list and cards, `SignalDetail` panel (selectors, header, table, mobile cards, no signal / no data) and `useSignalDetail` with reload at each M5 close for today · **Verify:** `npm run build` + local check against the mockup · **Est:** 3 SP
- [ ] 4. [infra] Push `master` (backend first, frontend when the user asks) and **validate on production**: Watchlist › ≡ on a pair opens today's detail; change day, broker and pair; a past day; a pair with no signal; a weekend day (no data); "opened" on the running signal; update at an M5 close; close the panel; mobile cards · **Verify:** manual (user validation) · **Est:** 0.5 SP
- [ ] 5. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 6.75 SP
