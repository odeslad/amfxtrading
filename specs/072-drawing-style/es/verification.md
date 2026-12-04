# 072 — Estilo propio de líneas de tendencia y rectángulos · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real |
|---|---|---|---|---|---|
| 1 | build | `npm run build` · `npx eslint` (DrawingTools, drawingStyle, ChartSettings) | ✅ build · 🕐 visual (tarea 3) | Build y lint limpios. Líneas y rectángulos llevan `width` / `style` opcionales (en vivo, guardados, cargados); al pintar cada campo es propio ?? Settings, así los dibujos sin ellos se ven como antes; Fibonacci conserva solo el color. `getDrawingStyle` / `setDrawingStyle` (redibuja + guarda). Paleta y grosores en `drawingStyle.ts`, que usa Settings | 1.5 / 0.5 |
