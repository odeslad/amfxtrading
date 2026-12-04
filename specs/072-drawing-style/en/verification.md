# 072 — Per-drawing style for trendlines and rectangles · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est / Actual |
|---|---|---|---|---|---|
| 1 | build | `npm run build` · `npx eslint` (DrawingTools, drawingStyle, ChartSettings) | ✅ build · 🕐 visual (task 3) | Build and lint clean. Lines and rectangles carry optional `width` / `style` (live, saved, loaded); painting resolves each field as own ?? Settings, so drawings without them look as before; Fibonacci keeps colour only. `getDrawingStyle` / `setDrawingStyle` (redraw + save). Palette and widths in `drawingStyle.ts`, used by Settings | 1.5 / 0.5 |
