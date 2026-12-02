# 070 — Órdenes rápidas: stop loss desde el clic del gráfico · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real |
|---|---|---|---|---|---|
| 1 | vitest + lint + typecheck + build | `npx vitest run src/routes/quick-orders.test.ts` · `npm run lint` · `tsc` (src + tests) · `npm run build` | ✅ | 6/6; los dos casos de "necesita stop loss" pasan de rechazados a aceptados | 0.5 / 0.25 |
