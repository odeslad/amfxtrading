# 096 — Un toque de zona solo cuenta con M5 en contra · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | vitest + build + reproducción local | `npm run lint`, `typecheck`, `build`, `npx vitest run`; reproducción del NZDCAD Darwinex del 09-12-2026 con las velas de producción (túnel de la BD) | ✅ | Pasan los 410 tests. El test nuevo "no rearma" falla sin el cambio. La reproducción solo conserva la señal de las 00:15; la de las 05:30 desaparece. | 1 | 0,5 |
| 2 | manual (usuario) | push `b75d212`, despliegue del backend, `/health` | ✅ | El usuario revisó el detalle del NZDCAD Darwinex del 09-12-2026: la fila muestra 0 señales y la señal de las 05:30 ya no está. Los casos de las 07:45 y las 10:00 se comprobaron con las velas: el precio se quedó 0,7 y 2 pips por encima de la EMA 24 de H1 (sin toque); el usuario deja la regla como está. | 0,25 | 0,5 |
| 3 | manual | cierre y archivo | ✅ | — | 0,25 | 0,25 |

**Total**: Est 1,5 SP · Real 1,25 SP. Calibración: un cambio de regla de una línea con reproducción sobre velas de producción cabe en media hora.

Pendiente: los días guardados antes del despliegue conservan la regla antigua hasta el recálculo (spec 097).
