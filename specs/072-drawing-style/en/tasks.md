# 072 — Per-drawing style for trendlines and rectangles · Tasks

Each task is one conventional commit. The project must build after every task. Frontend only: no backend deploy.

- [x] 1. [frontend] `DrawingTools.ts`: `width` / `style` on lines and rectangles (live and persisted), field-by-field fallback to Settings when painting, `getDrawingStyle` / `setDrawingStyle`; palette and widths move to `drawingStyle.ts` (Settings uses them) · **Verify:** `npm run build` + existing drawings unchanged in local · **Est:** 1.5 SP
- [ ] 2. [frontend] `DrawingStylePanel` (Popover on desktop, bottom sheet on mobile) + "Style…" in the context menu (`chartMenu.ts`, `ChartContextRequest.styleTarget` / `setDrawingStyle`) + `ChartSlot` opens and closes it · **Verify:** `npm run build` + mockup check in local · **Est:** 2 SP
- [ ] 3. [infra] Push `master` (frontend) and **validate on production**: "Style…" on a selected trendline and rectangle (not on a locked chart, nor on Fibonacci or texts); colour, width and style apply at once and stay after a reload and on mobile; a rectangle fill follows its colour; untouched values follow Settings when Settings changes; Reset to default; double click still cycles the colour · **Verify:** manual (user validation) · **Est:** 0.5 SP
- [ ] 4. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 4.25 SP
