# 088 — Collapsible candle sync · Design

## Approach
Frontend only.
- **`shared/ui/Section`** gains optional `collapsible`, `open` and `onToggle`: the header becomes a button (`aria-expanded`) with a ▸ / ▾ chevron, and the body renders only when open. `summary` (optional) shows in the header while collapsed. Without `collapsible` nothing changes for the current users. Shown in `/dev/ui`.
- **`DataSyncTab`**: open brokers in `useLocalStorage('settings.dataSync.open', [])`; each `BrokerBlock` passes `collapsible` when connected, the summary (`M5 n · M15 n · H1 n · H4 n · D1 n · last sync`, or the `ProgressBar` of the running timeframe while busy) and Sync selected as actions only while open. Expand all / Collapse all as `LinkButton`s next to the hint.
- The marked timeframes stay in `BrokerBlock` state; closing a block keeps them.

## Files
`shared/ui/Section/Section.tsx` + `.module.css`, `dev/UiCatalogPage.tsx`, `features/settings/DataSyncTab.tsx` + its CSS.

## Risks
- The header click must not fire from the action buttons: actions sit outside the toggle button.

## Mockup
https://claude.ai/artifact/Y9Ljb2bx5zyDKBZjEJJkDm — approved. Artboards: 1 desktop all collapsed, one syncing · 2 desktop one expanded · 3 mobile collapsed.
