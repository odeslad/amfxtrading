# 105 — Pinned accounts and positions in the header · Design

## Mockup

Approved by the user on 2026-12-11: https://claude.ai/artifact/Ld1FaS6XGN4sWPfi17KMXh

- **Desktop · pinned accounts and positions in the header** (`Main.dc.html`): header with AMFX, the pinned accounts (account icon + profit on top, broker below in white 10 px semibold), the pinned positions (symbol + P&L on top, broker below in grey 9 px), the user menu on the right; Journal › Accounts with a pin button per row (orange when pinned).

No mobile artboard: mobile stays as today.

## Approach

Frontend only. No backend, EA or contract change: the account messages already reach every client over the WebSocket.

### Pins of accounts — `lib/pinnedAccounts.ts` (new)
Same shape as `lib/pinnedPositions.ts`: a module store in `localStorage` (`accounts.pinned`, list of broker names in pin order), `usePinnedAccounts()` with `useSyncExternalStore`, `toggleAccountPin(broker)`. No clean-up: an account pin stays until unpinned (AC 7).

Alternative: one generic pin store used for both. Rejected for now: the two stores are ~30 lines each and positions have their own clean-up; a shared helper would be an early abstraction.

### Live profit of pinned accounts — `app/layout/usePinnedAccountProfit.ts` (new)
Listens to `account` messages with `useWs` and keeps `{ profit, currency }` for the pinned brokers only, so other accounts' messages cause no render. A broker with no message yet shows `—`. Same source as the Profit column of Journal › Accounts (`account.profit`).

### Header — `app/layout/PinnedBar.tsx` (replaces `PinnedPositions.tsx`)
- Rendered inside `<header>` between the brand and the user bar; `flex: 1; min-width: 0`, horizontal scroll with the 6 px project scrollbar, `white-space: nowrap` (AC 6). Renders nothing when there is nothing pinned (AC 2).
- Accounts first, then positions (AC 7). Each item is a `NavLink` with two lines:
  - account: account icon + profit (green ≥ 0, red < 0, mono 11 px) / broker (10 px, `--text`, 500) → `/journal?broker=<broker>` (AC 5);
  - position: symbol (side colour) + P&L / broker (9 px, `--muted`) → `/chart?broker&symbol` as today (AC 4).
- Keeps the spec 090 clean-up of position pins (moved as is from `PinnedPositions`).
- Hidden on mobile (`max-width: 768px`) with CSS; the header stays as today there.
- Styles in `PinnedBar.module.css` with the design-system variables only.

### Sidebar
`AppLayout.tsx` drops the `.pinned` block and its CSS (`.pinned`, `.sidebar:hover .pinned`). `PinnedPositions.tsx` and its CSS module are deleted.

### Pin button in Journal › Accounts
`AccountPinToggle.tsx` (new, next to `PinToggle.tsx`): same `IconButton` (`variant="bare"`, tone `active` when pinned, `aria-pressed`), labels "Pin account to header" / "Unpin account from header"; stops click and double-click from reaching the row. A first narrow column in the desktop table of `Accounts.tsx` (not in `AccountCard`, as mobile is out of scope). The position pin labels change from "side menu" to "header".

### Journal opened from a pinned account
`JournalPage` reads `?broker=` only on mount. When the user is already on Journal, clicking a pinned account changes only the query, so the effect must also run when `searchParams` has a `broker` (dependency on `searchParams`, still clearing the query after use) and switch to the Positions tab.

## Files

- new: `frontend/src/lib/pinnedAccounts.ts`, `frontend/src/app/layout/usePinnedAccountProfit.ts`, `frontend/src/app/layout/PinnedBar.tsx`, `PinnedBar.module.css`, `frontend/src/features/journal/AccountPinToggle.tsx`
- changed: `frontend/src/app/layout/AppLayout.tsx`, `AppLayout.module.css`, `frontend/src/features/journal/Accounts.tsx`, `JournalPage.tsx`, `PinToggle.tsx`
- deleted: `frontend/src/app/layout/PinnedPositions.tsx`, `PinnedPositions.module.css`
- docs: the frontend notes in `.claude/CLAUDE.md` are not affected.

## Risks

- A long list of pins in the header: it scrolls, and the user menu never shrinks (`flex-shrink: 0`).
- Account profit is only as fresh as the account messages (1 s); same as Journal › Accounts today.
