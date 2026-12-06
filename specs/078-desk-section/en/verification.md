# 078 — Desk section · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1. [frontend] Desk section | lint + build + local check | `npm run lint` · `npm run build` · local stack (backend 3001 with every feature off, Vite 5174) | ✅ pass | Main menu Journal · Chart · Desk · Settings; `/desk` opens Watchlist on desktop and the list on a phone; parts at `/desk/<part>`; old addresses redirect keeping their options (`RedirectKeepingSearch`), `/schemas` → `/desk/watchlist?tab=schemas`. Checked by the user on the local stack (Engine inside Desk). Deviations from the mockup: no title header on desktop (each part already shows its tabs), only on a phone next to the back chevron. | 2.5 SP | 0.75 SP |
