# 108 — Reproducción de velas · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | build + lint + vitest | `npm run build`, `npm run lint`, `npx vitest run` | ✅ | Build OK, lint limpio, 72 pruebas pasan (19 nuevas en `replayCandles.test.ts`: instante siguiente y anterior, hueco de fin de semana, vela en curso, varias velas por paso, periodo W1, fecha a instante, día sin velas, fecha aleatoria). Los tipos de vela, `parseCandles`, `TF_SECONDS`, el desplazamiento de la hora mostrada y la regla de fin de semana pasan a `features/chart/candles.ts`; `ChartSlot` y `LightweightChart` los importan sin cambio de comportamiento. La vela en curso toma su inicio de la vela guardada de la temporalidad del gráfico, así que no se calcula rejilla para ninguna temporalidad. | 2.5 | 1 |
