# 067 — Sharp drawings

> Status: **approved**

## Context
Trendlines and rectangles look blurred and faint next to the position and alert lines. Those are drawn by the chart library at the real resolution of the screen and aligned to its pixels. The drawings use a canvas of their own that ignores the resolution of the screen (the browser enlarges it on scaled and mobile screens) and place lines between two pixels, so a 1 px line spreads over two at half strength.

## Affected layers
- frontend

## User stories
- As a trader, I want my trendlines and rectangles as sharp and visible as the position and alert lines, so that I can read them at a glance.

## Acceptance criteria
- AC 1. WHEN a trendline or a rectangle is drawn THEN it uses the real resolution of the screen, on any zoom or scale and on mobile.
- AC 2. WHEN a line is horizontal or vertical (rectangle edges included) THEN it falls on whole pixels, with its full colour and the same thickness on every edge.
- AC 3. WHEN the style is dashed or dotted THEN it uses the same pattern as the position and alert lines, in proportion to its thickness.
- AC 4. WHEN a rectangle is shown THEN its border stands out and its fill still lets the candles show.
- AC 5. WHEN a drawing is being made, dragged or selected THEN it looks as sharp as when finished, handles included.
- AC 6. The other drawings on that canvas (Fibonacci, markers, symbols, text, ruler, rectangle labels) keep their size and place, and are sharp too.
- AC 7. WHEN the window moves to a screen with another scale, or the browser zoom changes, THEN the drawings stay sharp without a reload.
- AC 8. Selecting, dragging, resizing and the long press work as before; saved drawings and the colour, style and width in Settings do not change.

## Out of scope
- New colours, widths or a colour per drawing.
- The layer of alert and position labels and session separators.
- Backend and database.
