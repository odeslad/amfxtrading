# 070 — Órdenes rápidas: stop loss desde el clic del gráfico · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real |
|---|---|---|---|---|---|
| 1 | vitest + lint + typecheck + build | `npx vitest run src/routes/quick-orders.test.ts` · `npm run lint` · `tsc` (src + tests) · `npm run build` | ✅ | 6/6; los dos casos de "necesita stop loss" pasan de rechazados a aceptados | 0.5 / 0.25 |
| 2 | build | `npx eslint` (lib/quickOrders, settings) · `npm run build` | ✅ | Lint limpio, build OK. El frontend no tiene tests, así que el cálculo (SL del clic, lado, pips, TP en R) se comprueba a mano en la tarea 4. Settings pasa los presets guardados a `quickOrdersError` | 1.5 / 0.75 |
| 3 | build + prueba local | `npx eslint` (chartMenu, ChartSlot, QuickOrdersSection) · `npm run build` | 🕐 | Lint limpio, build OK. Menú y Settings siguen la maqueta; la prueba con precios reales va en la tarea 4 | 2 / 0.5 |
