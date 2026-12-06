# 078 — Desk section · Design

## Approach
Frontend only. A new `features/desk/DeskPage.tsx` is a layout route like Settings: `NavList` on the left (desktop) and an `<Outlet />` with the chosen part; on a phone the list alone at `/desk`, and the part with a back chevron at `/desk/<part>`. The four pages (`WatchlistPage`, `StatsPage`, `EnginePage`, `NotebookPage`) move inside unchanged; their own `?tab=`/`?view=` options keep working because they use `useSearchParams`, which is relative to the current address.

Alternative considered: Settings' `?section=` address (`/desk?section=watchlist`). Rejected: Watchlist and Notebook already use the query string for their own options, and a path per part is cleaner to link and bookmark.

## frontend
- `app/Router.tsx`:
  - `/desk` → `DeskPage` with children `watchlist`, `stats`, `engine`, `notebook`; the index route opens `watchlist` on desktop and the list on a phone.
  - Old routes → `RedirectKeepingSearch` (small component in `app/`) to `/desk/<part>` with the same query string: `/watchlist`, `/stats`, `/engine`, `/notebook`; `/schemas` → `/desk/watchlist?tab=schemas`.
- `features/desk/DeskPage.tsx` + `DeskPage.module.css`: `NavList` (`heading="Desk"`, `hrefOf` → `/desk/<part>`, `onSelect` → `navigate`), the part's title header, phone list/back as in `SettingsPage`. The part comes from the address (`useMatch`).
- `app/layout/AppLayout.tsx`: `NAV` becomes Journal, Chart, Desk (`/desk`, new `IconDesk`), Settings; the same list drives the phone bottom bar.
- `shared/ui/icons.tsx`: `IconDesk` (a desk outline, as in the mockup).
- Links to the old addresses inside the app (none found today besides the menu and the `/schemas` redirect) are checked with a search during the task; any found points to `/desk/...`.

## Files
`app/Router.tsx` · `app/RedirectKeepingSearch.tsx` (new) · `app/layout/AppLayout.tsx` · `shared/ui/icons.tsx` · `features/desk/DeskPage.tsx` + `.module.css` (new).

## Risks
- The side list takes about 200 px on desktop: Watchlist and the Notebook calendar get a little narrower.
- A page that styles itself for the full width (padding, its own page wrapper) may need its outer padding trimmed inside Desk; only spacing, never what it shows.
- Pages are loaded the same way as today (not lazy); no new dependency.

## Mockup
https://claude.ai/artifact/EsNmmsd6MK8o8GZRJdGory — approved 2026-12-06.
- Desktop · Desk › Watchlist: main menu Journal, Chart, Desk, Settings; Desk list on the left, part on the right with its address.
- Mobile · Desk list: the four parts as a list; bottom bar Journal, Chart, Desk, Settings.
- Mobile · Desk › Engine: the part with a back chevron to the list.
