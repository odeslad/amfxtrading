# 072 — Estilo propio de líneas de tendencia y rectángulos · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real |
|---|---|---|---|---|---|
| 1 | build | `npm run build` · `npx eslint` (DrawingTools, drawingStyle, ChartSettings) | ✅ build · 🕐 visual (tarea 3) | Build y lint limpios. Líneas y rectángulos llevan `width` / `style` opcionales (en vivo, guardados, cargados); al pintar cada campo es propio ?? Settings, así los dibujos sin ellos se ven como antes; Fibonacci conserva solo el color. `getDrawingStyle` / `setDrawingStyle` (redibuja + guarda). Paleta y grosores en `drawingStyle.ts`, que usa Settings | 1.5 / 0.5 |
| 2 | build | `npm run build` · `npx eslint` (ChartSlot, DrawingStylePanel, chartMenu, LightweightChart) | ✅ build · 🕐 visual (tarea 3) | Build y lint limpios. "Style…" encabeza la sección del dibujo para una línea o un rectángulo con el gráfico sin bloquear; `DrawingStylePanel` (Popover junto al punto del menú en escritorio, hoja inferior fija en móvil) aplica cada clic con `setDrawingStyle` y muestra "default (Settings)" en lo no fijado; Reset to default quita los tres. Se cierra con Close, Esc, clic fuera, cambio de gráfico o bloqueo. Nota de diseño: la petición expone `getDrawingStyle(id)` en lugar de un `styleTarget` precalculado | 2 / 0.75 |

**Arreglo tras el primer deploy**: el panel mostraba los colores en un desplegable con los 6 de Settings. Ahora los colores se ven en línea, como en la maqueta: `ColorPicker` gana `inline`. La paleta es el gris más la de 16 colores de las medias, en el panel y en Settings.
