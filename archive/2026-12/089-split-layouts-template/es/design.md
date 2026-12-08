# 089 — Los split layouts muestran la plantilla de medias · Diseño

## Enfoque
Solo frontend. `useMaTemplates().templateFor(broker, tf)` y `sourceOf(broker, tf)` ya resuelven la regla y recargan con el mensaje WS `ma_templates`.
- **`SplitLayoutsSection`**: una columna Template de solo lectura por lado: el nombre en naranja mono y una etiqueta pequeña con el origen (`broker · H1`, `broker`, `default`). En móvil va dentro de la tarjeta de cada lado.
- **`SplitLayoutsPanel`** (gráfico): la línea de cada lado añade `· <plantilla>`.
- Un pequeño `TemplateLabel` dentro de `features/settings` (o chart) pinta nombre + etiqueta; no hace falta pieza compartida nueva.

## Archivos
`features/settings/SplitLayoutsSection.tsx` + CSS, `features/chart/SplitLayoutsPanel.tsx` + CSS.

## Maqueta
https://claude.ai/artifact/BYV7mNk8p4ez4WprXpTXyJ — aprobada. Pantallas: 1 columna en Settings de escritorio · 2 panel del gráfico · 3 tarjetas en móvil.
