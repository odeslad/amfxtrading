# 075 — Watchlist: pantalla dividida, día de la lista y entrada activa · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real (SP) |
|---|---|---|---|---|---|
| 1 | vitest + build + velas reales | `npm test`, `npm run build`, `npm run lint`, `npm run typecheck`, script por el túnel (04/12) | ✅ | tests nuevos de `parseDay` e `isActive`; pasan 331 tests; el 04/12 reconstruye 49 pares (14 en darwinex), el Day R de GBPNZD 1.99 = la suma de su detalle de la 074; 6,4 s con cuatro pares a la vez | 2 / 0.75 |
