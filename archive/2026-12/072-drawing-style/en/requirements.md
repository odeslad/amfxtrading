# 072 — Per-drawing style for trendlines and rectangles

> Status: **closed**

## Context
Trendlines and rectangles take their colour, width and style (solid, dashed, dotted) from Settings › Display, the same for every drawing. The only per-drawing change today is the double click, which cycles the colour default → red → green. The user wants to give each line or rectangle its own colour, width and style from the chart itself, while Settings stays the default for new drawings.

## Affected layers
- frontend (the drawings are saved as JSON in `drawings.items`: no DB or backend change)

## User stories
- As a trader, I want to change the colour, width and style of one trendline or rectangle from the chart, so that I can tell my levels and zones apart.
- As a trader, I want Settings to stay the default for new drawings, so that I only style the ones that matter.

## Acceptance criteria
- AC 1. WHEN a trendline or rectangle is selected and I open the chart's context menu THEN it shows a "Style…" item.
- AC 2. WHEN I choose "Style…" THEN a small panel opens with colour, width and style for that drawing, showing its current values.
- AC 3. WHEN I change a value in the panel THEN the drawing updates at once and the change is saved with the chart's drawings (survives a reload and shows on other devices).
- AC 4. WHEN a rectangle gets a colour THEN its border uses it and its fill follows the same colour, as today.
- AC 5. WHEN a drawing has never been styled THEN it keeps following Settings, including later changes to Settings.
- AC 6. WHEN I change only some values of a drawing THEN the others keep following Settings.
- AC 7. WHEN the panel offers "Reset to default" and I use it THEN the drawing follows Settings again.
- AC 8. WHEN I double click a trendline or rectangle THEN the colour still cycles default → red → green as today (only the colour).
- AC 9. WHEN the chart is locked THEN "Style…" is not offered.
- AC 10. WHEN I create a new drawing THEN it uses the Settings values.

## Out of scope
- Fibonacci, markers, symbols and texts.
- Horizontal lines (they do not exist yet).
- Separate fill colour or opacity for rectangles.
- Copying a style to other drawings.
