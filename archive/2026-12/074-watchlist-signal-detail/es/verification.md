# 074 — Watchlist: detalle de señales · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real (SP) |
|---|---|---|---|---|---|
| 1 | vitest + build | `npx vitest run src/watchlist`, `npm run build`, `npm run lint`, `npm test` | ✅ | 2 casos nuevos (todas las señales con hora de stop y de MFE, repaso cortado al final del día); pasan 318 tests | 1.5 / 0.5 |
| 2 | vitest + build + velas reales | `npx vitest run src/watchlist`, `npm run build`, `npm run lint`, `npm test`, script por el túnel (darwinex AUDCAD/USDCAD 03-12, USDJPY 04-12, domingo 29-11) | ✅ | 2 casos nuevos; pasan 320 tests; los días reales dan 5, 3 y 1 señales con hora de stop y de MFE, el domingo `hasData: false`. Cada señal lleva su sentido (USDCAD pasó de venta a compra ese día) | 1.5 / 0.75 |
| 3 | build + lint | `npm run build`, `npx eslint src/features/watchlist` | ✅ (la revisión visual pasa a producción, tarea 4, a petición del usuario) | botón de detalle en filas y tarjetas, panel con selectores, cabecera, columna Side, `opened`, tarjetas en móvil, estados vacíos, recarga con el mensaje `candle` de M5 para hoy | 3 / 1 |
| 4 | manual (usuario, producción) | push backend → frontend | ✅ | el usuario validó en producción el detalle, Exit, Risk, Day R, Target, Total, From y el resultado de las señales con stop (04–05/12) | 0.5 / 0.5 |
| 5 | manual | cierre + archivo | ✅ | Est vs Real registrado, estado cerrado, movida a `archive/2026-12/` | 0.25 / 0.25 |

## Ajustes acordados durante la validación
- `fix(backend)` `deecfcd`: las velas de hoy se cargan sin fecha final (una fecha fuera de rango había vaciado la lista en vivo).
- `fix(backend)` `073ff52`: se rechazaba el día del detalle (un `\d` perdido en la comprobación); ahora lo cubre un test de la ruta.
- `fix(frontend)` `aa10ef5`: el detalle muestra por qué no cargó en lugar de quedarse cargando.
- `3792d06`: columna Exit (`stop`, `next`, `23:00`, `opened`) y "1R" pasa a "Risk".
- `a43383d` + `7fe2178`: Day R por par (stop -1R, señal sustituida en la entrada siguiente, la última en vivo).
- `2f59eb4` + `de46b8b`: selector Target (Off, 1–5R) aplicado al Day R y al resultado del detalle.
- `132e664` + `65f3dcb`: Exit `target HH:MM` y un Total de los Day R.
- `17288cb` + `a029ccb`: hora From; solo cuentan las señales desde esa hora, el seguimiento sigue desde las 23:00.
- `50fe751`: una señal con stop muestra -1R en el detalle aunque M5 vuelva a estar en contra.
- Pendiente, a la spec 075: pantalla dividida, selector de día de la lista, marca de entrada activa. El cierre de la 073 sigue esperando la comprobación del cambio de día a las 23:00 (domingo/lunes).

**Total**: Est 6.75 SP · Real 6 SP (3.25 en las tareas previstas, ~2.75 en los ajustes). Calibración: lo previsto volvió a costar la mitad; la ronda de validación añadió casi lo mismo, con dos fallos que los tests unitarios no vieron (rango de fechas de Prisma, una regex): tests de ruta y una prueba con datos reales antes de cada push los habrían cazado.
