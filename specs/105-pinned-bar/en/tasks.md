# 105 — Pinned accounts and positions in the header · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: frontend only (deployed when the user asks).

- [x] 1. [frontend] Pinned positions move to the header: `PinnedBar` inside `<header>` between AMFX and the user bar (two-line items, horizontal scroll, hidden on mobile, nothing when empty), keeping the spec 090 clean-up; the sidebar's pinned block and `PinnedPositions` are removed; position pin labels say "header" · **Verify:** `npm run build` + `npm run lint` + `vitest` (pinnedPositions tests still pass) + local run of the app: pin a position, see it in the header, not in the sidebar · **Est:** 1 SP
- [x] 2. [frontend] Account pins: `lib/pinnedAccounts.ts`, `AccountPinToggle` as the first column of the Journal › Accounts desktop table, `usePinnedAccountProfit` from the `account` messages, accounts first in `PinnedBar` (profit coloured, broker in white, `—` without data) linking to `/journal?broker=`, and `JournalPage` applying `?broker=` also when already on Journal · **Verify:** `npm run build` + `npm run lint` + `vitest` (new tests for the account pin store) + local run against the production data with flags off: pin and unpin accounts, profit updates live, click opens Positions filtered · **Est:** 1.5 SP
- [ ] 3. [infra] Push `master` and, when the user asks, deploy the frontend; **validate on production**: pin two accounts and a position, the header shows them as in the mockup with live profit, the sidebar has no pinned list, clicking an account filters Journal › Positions, unpinning removes it, mobile shows no pins · **Verify:** manual (user validation) · **Est:** 0.25 SP
- [ ] 4. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 3 SP
