# 072 — Per-drawing style for trendlines and rectangles · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est / Actual |
|---|---|---|---|---|---|
| 1 | build | `npm run build` · `npx eslint` (DrawingTools, drawingStyle, ChartSettings) | ✅ build · ✅ production (task 3) | Build and lint clean. Lines and rectangles carry optional `width` / `style` (live, saved, loaded); painting resolves each field as own ?? Settings, so drawings without them look as before; Fibonacci keeps colour only. `getDrawingStyle` / `setDrawingStyle` (redraw + save). Palette and widths in `drawingStyle.ts`, used by Settings | 1.5 / 0.5 |
| 2 | build | `npm run build` · `npx eslint` (ChartSlot, DrawingStylePanel, chartMenu, LightweightChart) | ✅ build · ✅ production (task 3) | Build and lint clean. "Style…" heads the drawing section for a line or rectangle on an unlocked chart; `DrawingStylePanel` (Popover beside the menu point on desktop, fixed bottom sheet on mobile) applies each click through `setDrawingStyle` and shows "default (Settings)" for unset values; Reset to default clears all three. Closes on Close, Esc, outside click, chart change or lock. Design note: the request exposes `getDrawingStyle(id)` instead of a precomputed `styleTarget` | 2 / 0.75 |
| 3 | manual | push `master` (frontend) | ✅ | Validated by the user on production (desktop and mobile): Style… on lines and rectangles, colour/width/style applied and kept, fill follows colour, untouched values follow Settings, Reset, double click, old drawings unchanged | 0.5 / 0.5 |
| 4 | manual | close + archive | ✅ | Est vs Actual recorded, status closed, moved to `archive/2026-12/` | 0.25 / 0.25 |

**Total**: Est 4.25 SP · Actual 2.25 SP (incl. the palette fix, ~0.25). Calibration: frontend features on existing pieces keep landing at about half the estimate.

**Pending**: unify the colour palettes (trendline grey + the moving-average palette) in a later spec, as the user asked.

**Fix after the first deploy**: the panel showed the colours in a drop-down with the 6 Settings colours. Now the colours show inline, as in the mockup: `ColorPicker` gains `inline`. The palette is grey plus the 16-colour moving-average palette, in the panel and in Settings.
