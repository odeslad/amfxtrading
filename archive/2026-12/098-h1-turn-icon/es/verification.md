# 098 — Icono de giro de H1 en la fila de la watchlist · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | vitest + lint + build | `npm run lint`, `npm run build`, `npx vitest run` | ✅ | Pasan 36 tests (2 nuevos de `turnedFrom`), lint limpio, build correcto. El icono es el símbolo dorado ↻ sin caja acordado en la maqueta. `WatchlistPage` no cambia: la fila de la variante ya conserva todas las señales del día. | 1 | 0,5 |
| 2 | manual (usuario) | push `9b3e9c5`, bundle `index-Dy9va0su.js` | ✅ | El usuario confirmó el icono en AUDUSD Darwinex 09-12-2026 en producción. | 0,25 | 0,25 |
| 3 | manual | cierre y archivo | ✅ | — | 0,25 | 0,25 |

**Total**: Est 1,5 SP · Real 1 SP. Calibración: una marca solo de frontend con datos que la fila ya trae es medio punto.
