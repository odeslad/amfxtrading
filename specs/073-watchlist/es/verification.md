# 073 — Watchlist · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real |
|---|---|---|---|---|---|
| 1 | vitest + checks de CI | `npx vitest run src/watchlist` · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ | 9 tests pasan: paso de EMA en vivo, ayudas de tendencia / lado / zona, entrada alcista con 2 señales, precio más allá de la EMA 48 mantiene el par, un toque con M5 a favor se ignora, entrada bajista, el cruce de H1 saca el par, las velas antes de la jornada no cuentan, pocas velas no dan nada. Reglas contrastadas con el gráfico USDCAD del usuario del 2026-12-03 (flechas sobre las 00:40, 06:30 y 10:25 coinciden con la regla del cruce simple; sin filtro); la prueba con velas reales llega en la tarea 2 | 2.5 / 0.75 |
