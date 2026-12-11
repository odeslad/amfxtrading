# 105 — Cuentas y posiciones fijadas en el header · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | build + lint + vitest + app en local | `npm run build`, `npm run lint`, `npx vitest run` | ✅ build, lint, tests · 🕐 app en local | Build OK, lint limpio, 36 tests pasan (incluidos los de pinnedPositions). `PinnedPositions` pasa a `PinnedBar` dentro del header, se quitan el bloque del menú lateral y su CSS, y las etiquetas del pin y la pista del menú del gráfico dicen "header". La prueba en local se hace junto con la tarea 2. | 1 | 0,5 |
