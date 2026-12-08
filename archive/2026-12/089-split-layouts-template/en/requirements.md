# 089 — Split layouts show the MA template

> Status: **closed**
> Follows: [063 — Split layouts](../../../../archive/2026-11/063-split-layouts/en/requirements.md) and spec 052 (MA templates)

## Context
A split layout stores broker, pair and timeframe per side; the moving averages each chart draws come from the MA template rule of spec 052 (broker + timeframe → broker → default). The layout never shows which template that is, so the user can't see the strategy each side will open with.

## Affected layers
- frontend

## User stories
- As a trader, I want each side of a split layout to show the MA template it will draw, so that I know the strategy before applying it.

## Acceptance criteria
- AC 1. WHEN Settings › Display › Split layouts shows a layout THEN each side shows, read only, the template its chart will draw and where it comes from (`broker · TF`, `broker`, `default`).
- AC 2. WHEN the chart's split layouts panel lists the layouts THEN each side shows its template name.
- AC 3. WHEN an assignment changes (Settings or the chart's indicators panel) THEN the template shown follows at once.
- AC 4. On mobile the template sits inside each side's card.

## Out of scope
- Choosing a template per layout; changing the assignment rule.
