# 067 — Sharp drawings · Design

## Approach
- **Canvas at screen resolution**: the canvas gets `width × devicePixelRatio` real pixels and keeps its CSS size; the context is scaled by the ratio, so every existing coordinate, handle, label and hit test stays in CSS pixels.
- `paneRect` and `redraw` use the CSS size, no longer `canvas.width` / `height`.
- **Whole pixels**: trendlines and rectangles are stroked in real pixels. Thickness `max(1, floor(width × ratio))`, the same as the price lines (option A). Horizontal and vertical segments are rounded to whole pixels, shifted half a pixel when the thickness is odd (what the chart library does). Sloped lines keep their exact ends.
- **Pattern**: the library's, relative to the real thickness: dashed `2×/2×`, dotted `1×/1×`. The four edges of a rectangle are four segments, so the corners always look the same.
- **Fill**: from 8 % to 12 %.
- **Scale change**: a `matchMedia` listener on the ratio, plus the existing `ResizeObserver`, resize the canvas and repaint.

## Alternatives
- Chart library primitives instead of the canvas: sharp by default, but rewrites all painting, dragging and selection. Rejected.
- CSS `image-rendering`: does not recover the lost resolution. Rejected.

## Files
- `features/chart/pixelSnap.ts` (new): real thickness, pattern and rounding; pure functions.
- `features/chart/DrawingTools.ts`: size, `redraw`, `paneRect`, `paintLine`, `paintRect`.
- `features/chart/LightweightChart.tsx`: sizing of the drawings canvas and scale change.

## Risks
- Anything that read `canvas.width` as CSS size: only `paneRect` and `redraw` do.
- Four times (up to nine on mobile) more pixels to clear per repaint; the canvas repaints on events only (spec 042). Measured in the task.
- The dash pattern becomes tighter than today's 4/4: agreed in the mockup.
- Fibonacci uses the same thickness and pattern code as lines, so its lines change the same way; the price labels do not.

## Mockup
https://claude.ai/artifact/9JRim8e3rYJ4Hiz28f34HC — artboards `Main` (today), `A`, `B`, `B16`, `MobileToday`, `MobileA`, `MobileB`. Chosen first: `B`; in the local review it was too thick. **Approved: `A` and `MobileA`** (thickness of the price lines, fill 12 %).
