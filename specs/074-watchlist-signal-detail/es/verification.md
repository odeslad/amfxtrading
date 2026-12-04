# 074 — Watchlist: detalle de señales · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real (SP) |
|---|---|---|---|---|---|
| 1 | vitest + build | `npx vitest run src/watchlist`, `npm run build`, `npm run lint`, `npm test` | ✅ | 2 casos nuevos (todas las señales con hora de stop y de MFE, repaso cortado al final del día); pasan 318 tests | 1.5 / 0.5 |
| 2 | vitest + build + velas reales | `npx vitest run src/watchlist`, `npm run build`, `npm run lint`, `npm test`, script por el túnel (darwinex AUDCAD/USDCAD 03-12, USDJPY 04-12, domingo 29-11) | ✅ | 2 casos nuevos; pasan 320 tests; los días reales dan 5, 3 y 1 señales con hora de stop y de MFE, el domingo `hasData: false`. Cada señal lleva su sentido (USDCAD pasó de venta a compra ese día) | 1.5 / 0.75 |
