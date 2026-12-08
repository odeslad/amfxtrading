# 088 — Sincronización de velas plegable · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/shared/ui/Section src/dev` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; `collapsible` / `open` / `onToggle` / `summary`, acciones fuera del botón de plegado; ejemplo en `/dev/ui` | 0,5 | 0,25 |
| 2 | lint + build + vitest | `eslint src/features/settings` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; brokers abiertos en `settings.dataSync.open`; resumen por temporalidad + última sincronización, barra de progreso al sincronizar; Sync selected solo abierto | 1 | 0,5 |
| 3 | manual (validación del usuario) | push `bbdf398`, deploy del frontend | ✅ usuario: "perfecto" | 0,25 | 0,1 |
| 4 | manual | cerrar y archivar | ✅ | 0,1 | 0,1 |

**Total**: Est 1,85 SP · Real 0,95 SP. Calibración: una variante plegable de un componente compartido existente ronda medio punto.
