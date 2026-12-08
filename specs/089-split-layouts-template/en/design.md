# 089 — Split layouts show the MA template · Design

## Approach
Frontend only. `useMaTemplates().templateFor(broker, tf)` and `sourceOf(broker, tf)` already resolve the rule and reload on the WS `ma_templates` message.
- **`SplitLayoutsSection`**: a read-only Template column per side: the name in orange mono plus a small source tag (`broker · H1`, `broker`, `default`). On mobile it goes into each side's card.
- **`SplitLayoutsPanel`** (chart): each side's line adds `· <template>`.
- A small `TemplateLabel` inside `features/settings` (or chart) renders name + tag; no new shared piece needed.

## Files
`features/settings/SplitLayoutsSection.tsx` + CSS, `features/chart/SplitLayoutsPanel.tsx` + CSS.

## Mockup
https://claude.ai/artifact/BYV7mNk8p4ez4WprXpTXyJ — approved. Artboards: 1 desktop Settings column · 2 chart panel · 3 mobile cards.
