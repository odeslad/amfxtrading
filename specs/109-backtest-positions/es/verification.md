# 109 — Posiciones y libreta del backtest · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | build + lint + typecheck + vitest | `npm run build`, `npm run lint`, `npm run typecheck`, `npm test` | ✅ | Build OK, lint limpio, typecheck OK, 486 pruebas pasan (7 nuevas en `spreads.test.ts`: media, ticks de más de 10 minutos fuera, `null` sin ticks, brokers y pares separados, ticks no utilizables ignorados, como mucho 10 minutos guardados). `store/spreads.ts` guarda una suma por minuto y par; `index.ts` lo alimenta junto a `setTick`; `GET /symbols/spread?broker=&symbol=` responde `{ spread }` en unidades de precio o `null`, `400` sin broker o par; documentado en `docs/architecture.md`. La ruta con ticks en vivo se comprueba en producción en la tarea 8. | 1 | 0.5 |
