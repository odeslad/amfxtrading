# 070 — Órdenes rápidas: stop loss desde el clic del gráfico · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real |
|---|---|---|---|---|---|
| 1 | vitest + lint + typecheck + build | `npx vitest run src/routes/quick-orders.test.ts` · `npm run lint` · `tsc` (src + tests) · `npm run build` | ✅ | 6/6; los dos casos de "necesita stop loss" pasan de rechazados a aceptados | 0.5 / 0.25 |
| 2 | build | `npx eslint` (lib/quickOrders, settings) · `npm run build` | ✅ | Lint limpio, build OK. El frontend no tiene tests, así que el cálculo (SL del clic, lado, pips, TP en R) se comprueba a mano en la tarea 4. Settings pasa los presets guardados a `quickOrdersError` | 1.5 / 0.75 |
| 3 | build + prueba local | `npx eslint` (chartMenu, ChartSlot, QuickOrdersSection) · `npm run build` | ✅ build · ✅ visual (tarea 4) | Lint limpio, build OK. Menú y Settings siguen la maqueta; probado con precios reales en la tarea 4 | 2 / 0.5 |
| 4 | manual (validación del usuario) | push de `master`: backend solo (`af506f9`, deploy en verde), luego frontend (`8138e6c`) | ✅ | El usuario lo validó en producción: clic derecho encima del precio con el preset "Coberturas" en Risk % abrió Quick sell a mercado con el SL del clic (78,8 pips) y el TP en R medido desde él | 0.75 / 0.25 |
| 5 | manual | cerrar y archivar | ✅ | — | 0.25 / 0.25 |

**Total**: Est 5 SP · Real 2 SP. Calibración: un cambio que reutiliza el plan y la confirmación existentes cuesta bastante menos de la mitad de lo estimado.
