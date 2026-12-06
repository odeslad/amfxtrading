# 080 — Reglas ajustables del engine · Diseño

## db
`engine_settings` gana: `risk_pct` (float, por defecto 0,5), `pause_from` (int, minutos del reloj de Madrid, por defecto 1365 = 22:45), `pause_to` (int, por defecto 120 = 02:00), `spread_ratio` (float, por defecto 2; 0 = Off), `spread_window` (int, minutos, por defecto 10). Migración escrita a mano; la fila actual toma los valores por defecto, así que el engine se comporta como hoy hasta que se cambie algo.

## backend
- `engine-rules.ts`: `RISK_PCT`, `OPEN_FROM_MS`, `SPREAD_MAX_RATIO` pasan a ser los valores por defecto; `inOpeningHours(crossAt, pauseFrom, pauseTo)` y `spreadTooWide(spread, average, ratio)` reciben el ajuste (ratio 0 = nunca demasiado ancho). Los minutos se pasan al reloj de día de las velas (el día empieza a las 23:00 de Madrid): se abre desde `pauseTo` hasta `pauseFrom`. Listas de valores permitidos exportadas: `RISK_OPTIONS`, `PAUSE_FROM_OPTIONS` (20:00–22:45), `PAUSE_TO_OPTIONS` (00:00–06:00), `SPREAD_RATIO_OPTIONS` (0, 1,5, 2, 3), `SPREAD_WINDOW_OPTIONS` (5, 10, 15, 30).
- `engine.ts`: las muestras de spread se guardan 30 min (la ventana más larga); la media usa la ventana del ajuste; los lotes se calculan con `settings.riskPct`; el texto del salto usa las horas elegidas.
- `routes/engine.ts`: `parseEngineSettings` valida los cinco campos nuevos contra las listas (400); `GET` los devuelve (`riskPct` deja de ser constante); `settingsText` añade "Risk 0.5% · Pause 22:45–02:00 · Spread 2×/10m" (o "Spread off").

## frontend
- `EngineSettings.tsx`: "Risk per 1R" pasa a `Select`; filas nuevas "No new trades" (dos `Select`, desde → hasta) y "Spread filter" (dos `Select`, límite y ventana; ventana desactivada con Off), todo guardado al momento como el resto. El `Hint` "Session rules (fixed)" se queda solo con el cierre de las 22:45.
- `useEngineSettings.ts`: el tipo gana los cinco campos.

## Contrato
Sin cambios en el EA. `GET/PUT /engine/settings` gana campos; el frontend sale después del backend.

## Riesgos
- Una pausa mal puesta podría bloquear todas las aperturas: las listas dejan "desde" antes de las 22:45 y "hasta" antes de las 06:00, así que siempre queda al menos 06:00–20:00.
- Subir el riesgo solo cambia las operaciones nuevas.

## Maqueta
https://claude.ai/artifact/1fs6xansScsgYBYaopJTUe — aprobada el 2026-12-06.
- Escritorio · Desk › Engine con las tres listas y el cuadro fijo reducido.
- Móvil · los mismos ajustes apilados.
