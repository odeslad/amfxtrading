# 105 — Pinned accounts and positions in the header

> Status: **closed**

## Context
Spec 090 lets the user pin open positions from Journal › Positions; the pinned ones show at the bottom of the desktop sidebar (symbol, P&L, broker) and link to the chart. Accounts cannot be pinned, and on mobile the pinned list is not visible at all because the sidebar is replaced by the bottom nav. The user wants to keep an eye on the floating profit of chosen accounts while working anywhere in the app.

## Affected layers
- frontend

## User stories
- As a trader, I want to pin an account from Journal › Accounts, so that its floating profit stays in sight on every desktop screen.
- As a trader, I want pinned accounts and pinned positions together in the header on desktop, so that I see them on every screen without opening the side menu.

## Acceptance criteria
- AC 1. WHEN the user taps the pin button of an account in Journal › Accounts (desktop table) THEN the account is pinned; tapping it again unpins it. Pins are kept per device across reloads, like position pins.
- AC 2. WHEN at least one account or position is pinned THEN, on desktop, the pinned items show in the header right after AMFX, on every screen; WHEN nothing is pinned THEN the header is as today. The header keeps its height.
- AC 3. WHEN an account is pinned THEN the header shows its broker name and its floating profit (the account's `profit`, sum of its open positions), green when ≥ 0 and red when < 0, in the account currency, updating live from the account messages.
- AC 4. WHEN a position is pinned THEN it shows in the header with the same data as today (symbol coloured by side, P&L, broker) and still links to the chart of its broker and symbol; the sidebar no longer shows the pinned list.
- AC 5. WHEN a pinned account is tapped THEN the app opens Journal › Positions filtered by that broker (the same as double-clicking the account row).
- AC 6. WHEN the items do not fit the header width THEN they scroll horizontally, without wrapping to a second line or pushing the user menu out.
- AC 7. Accounts first, then positions, each in the order they were pinned. Position pins keep the spec 090 clean-up (a closed position leaves the header); an account pin stays until the user unpins it, and an account with no live data shows `—`.

## Out of scope
- Mobile: the header and the screens stay as today (no pinned items on mobile).
- Other account data in the header (equity, balance, day P&L).
- Reordering pins by drag, or pinning from the header itself.
- Syncing pins between devices (backend).
