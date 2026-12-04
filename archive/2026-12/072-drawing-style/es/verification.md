# 072 — Estilo propio de líneas de tendencia y rectángulos · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real |
|---|---|---|---|---|---|
| 1 | build | `npm run build` · `npx eslint` (DrawingTools, drawingStyle, ChartSettings) | ✅ build · ✅ producción (tarea 3) | Build y lint limpios. Líneas y rectángulos llevan `width` / `style` opcionales (en vivo, guardados, cargados); al pintar cada campo es propio ?? Settings, así los dibujos sin ellos se ven como antes; Fibonacci conserva solo el color. `getDrawingStyle` / `setDrawingStyle` (redibuja + guarda). Paleta y grosores en `drawingStyle.ts`, que usa Settings | 1.5 / 0.5 |
| 2 | build | `npm run build` · `npx eslint` (ChartSlot, DrawingStylePanel, chartMenu, LightweightChart) | ✅ build · ✅ producción (tarea 3) | Build y lint limpios. "Style…" encabeza la sección del dibujo para una línea o un rectángulo con el gráfico sin bloquear; `DrawingStylePanel` (Popover junto al punto del menú en escritorio, hoja inferior fija en móvil) aplica cada clic con `setDrawingStyle` y muestra "default (Settings)" en lo no fijado; Reset to default quita los tres. Se cierra con Close, Esc, clic fuera, cambio de gráfico o bloqueo. Nota de diseño: la petición expone `getDrawingStyle(id)` en lugar de un `styleTarget` precalculado | 2 / 0.75 |
| 3 | manual | push `master` (frontend) | ✅ | Validado por el usuario en producción (escritorio y móvil): Style… en líneas y rectángulos, color/grosor/estilo aplicados y guardados, el relleno sigue al color, lo no tocado sigue a Settings, Reset, doble clic, dibujos antiguos sin cambios | 0.5 / 0.5 |
| 4 | manual | cierre + archivo | ✅ | Est vs Real registrado, estado cerrado, movida a `archive/2026-12/` | 0.25 / 0.25 |

**Total**: Est 4.25 SP · Real 2.25 SP (incluye el arreglo de la paleta, ~0.25). Calibración: las funciones de frontend sobre piezas existentes siguen saliendo en torno a la mitad de lo estimado.

**Pendiente**: unificar las paletas de colores (gris de las líneas + paleta de las medias) en una spec futura, como pidió el usuario.

**Arreglo tras el primer deploy**: el panel mostraba los colores en un desplegable con los 6 de Settings. Ahora los colores se ven en línea, como en la maqueta: `ColorPicker` gana `inline`. La paleta es el gris más la de 16 colores de las medias, en el panel y en Settings.
