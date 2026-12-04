# 072 — Per-drawing style for trendlines and rectangles · Design

## Approach
Each trendline and rectangle may carry its own `color`, `width` and `style`. Each one is optional: a missing value falls back to Settings › Display. The fields go in the drawing's JSON in `drawings.items`, so the backend and DB stay as they are. The style is edited from a new "Style…" item in the chart's context menu, which opens a small panel. On desktop the panel floats beside the drawing; on mobile it is a bottom sheet. Every change applies at once and saves through the existing drawings save.

## Frontend

### `DrawingTools.ts`
- `LineDrawing` / `RectDrawing` and `PersistedLine` / `PersistedRect` gain `width?: number` and `style?: TrendlineStyle`. `color?` already exists.
- `toPersisted` / `applyPersisted` carry the two new fields. Older drawings have none, so they follow Settings (AC 5).
- `paintLine` / `paintRect` resolve each value as `own ?? appearance`, field by field (AC 6). The rectangle fill keeps following the resolved colour (AC 4).
- New public methods:
  - `getDrawingStyle(id)` returns `{ kind: 'line' | 'rect', color?, width?, style? } | null`. It returns null for other kinds.
  - `setDrawingStyle(id, patch)` sets or clears fields: `undefined` means "follow Settings". It then redraws and calls `onChange`, so the existing save runs (AC 3, AC 7).
- The double click keeps cycling `color` only (AC 8).

### `LightweightChart.tsx`
- `ChartContextRequest` gains `getDrawingStyle(id)` (the target for "Style…": the drawing under the pointer, else the selected one; null for other kinds).
- It also gains `setDrawingStyle(id, patch)`, passed through to the manager, like `deleteDrawing`.

### `chartMenu.ts`
- A "Style…" item heads the drawing section when that drawing is a line or rectangle and the chart is not locked (AC 1, AC 9). New handler `onStyleDrawing(target)`.

### `DrawingStylePanel` (new, `features/chart/`)
- Props: the target, the Settings defaults, `onChange(patch)` and `onClose`.
- Built from `shared/ui`:
  - `Popover` on desktop, anchored at the menu's point.
  - The same `Popover` fixed to the bottom on mobile, as a bottom sheet.
  - `ColorPicker` with the Settings palette.
  - `Segmented` for width (1/2/3 px) and style (Solid/Dashed/Dotted).
  - `LinkButton` "Reset to default".
  - `Button` Close.
- A value that is not set shows the Settings value selected plus the hint "default (Settings)".
- The panel keeps its own copy of the values, so it reflects each click at once.
- `TRENDLINE_COLORS` / `TRENDLINE_WIDTHS` move from `ChartSettings.tsx` to a shared module, so Settings and the panel offer the same choices.

### `ChartSlot.tsx`
- Holds the open target and renders the panel. It closes on Close, Esc or an outside click, when the drawing is deleted, and when the symbol or timeframe changes.

## Data flow
Panel → `setDrawingStyle` (manager) → redraw + `onChange` → `handleDrawingsChange` → `PUT /drawings`. This is the same path as moving a drawing, so the change reaches other devices on their next load.

## Files
`DrawingTools.ts` · `LightweightChart.tsx` · `chartMenu.ts` · `ChartSlot.tsx` · `DrawingStylePanel.tsx` + `.module.css` (new) · `ChartSettings.tsx` · new `drawingStyle.ts` (palette and widths).

## DB / backend
None. `items` is free JSON.

## Risks
- **Mixed versions.** A device on an older build loads styled drawings and draws them with Settings. When it saves, its `toPersisted` drops `width` and `style`. This only lasts until the device reloads after the deploy.
- **Colour cycle.** The double-click colour cycle sets `color` to red or green, or back to unset. It does not touch width or style.

## Mockup
https://claude.ai/artifact/21CHwUCRhTFyzsAQYXNSh9 — approved.
- Desktop · selected drawing + context menu ("Style…")
- Desktop · Style panel (trendline and rectangle)
- Mobile · Style as a bottom sheet
