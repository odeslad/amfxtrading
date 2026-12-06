# 078 — Desk section · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1. [frontend] Desk section | lint + build + local check | `npm run lint` · `npm run build` · local stack (backend 3001 with every feature off, Vite 5174) | ✅ pass | Main menu Journal · Chart · Desk · Settings; `/desk` opens Watchlist on desktop and the list on a phone; parts at `/desk/<part>`; old addresses redirect keeping their options (`RedirectKeepingSearch`), `/schemas` → `/desk/watchlist?tab=schemas`. Checked by the user on the local stack (Engine inside Desk). Deviations from the mockup: no title header on desktop (each part already shows its tabs), only on a phone next to the back chevron. | 2.5 SP | 0.75 SP |
| 2. [infra] Production validation | manual | push `a882fb5` (frontend) | ✅ pass | Validated by the user on 2026-12-06 ("la desk buena"). Later, outside this spec, Schemas became its own Desk part (`debc760`). | 0.25 SP | 0.25 SP |
| 3. [specs] Close | manual | `git mv` to `archive/2026-12/` | ✅ pass | — | 0.25 SP | 0.1 SP |

**Total**: Est 3 SP · Actual 1.1 SP. Calibration: a routing change that reuses existing screens and shared parts (`NavList`) is about a third of its estimate.
