# 072 — Estilo propio de líneas de tendencia y rectángulos · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Solo frontend: sin deploy de backend.

- [x] 1. [frontend] `DrawingTools.ts`: `width` / `style` en líneas y rectángulos (en vivo y guardados), al pintar cada valor cae a Settings por separado, `getDrawingStyle` / `setDrawingStyle`; la paleta y los grosores pasan a `drawingStyle.ts` (Settings los usa) · **Verificar:** `npm run build` + los dibujos existentes no cambian en local · **Est:** 1.5 SP
- [x] 2. [frontend] `DrawingStylePanel` (Popover en escritorio, hoja inferior en móvil) + "Style…" en el menú contextual (`chartMenu.ts`, `ChartContextRequest.styleTarget` / `setDrawingStyle`) + `ChartSlot` lo abre y lo cierra · **Verificar:** `npm run build` + comprobar contra la maqueta en local · **Est:** 2 SP
- [ ] 3. [infra] Push de `master` (frontend) y **validar en producción**: "Style…" en una línea de tendencia y un rectángulo seleccionados (no en un gráfico bloqueado, ni en Fibonacci o textos); color, grosor y estilo se aplican al momento y siguen tras recargar y en el móvil; el relleno del rectángulo sigue a su color; lo no tocado sigue a Settings cuando Settings cambia; Reset to default; el doble clic sigue rotando el color · **Verificar:** manual (validación del usuario) · **Est:** 0.5 SP
- [ ] 4. [specs] Registrar Est vs Real en `verification.md` (ambos idiomas), cerrar la spec y archivarla en `archive/YYYY-MM/` · **Verificar:** manual · **Est:** 0.25 SP

**Estimación total**: 4.25 SP
