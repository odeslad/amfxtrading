# 091 — Temporalidad semanal (W1) · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + typecheck + test | `npm run lint` · `npm run typecheck` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 395 tests pasan (cierre W1, W1 ausente en EAs antiguos, objetivo por defecto W1, listas de sincronización); `w1_*` opcional en `TickData`; el test de tiempos del named pipe falló una vez con carga y pasó en las dos repeticiones (ajeno) | 1,5 | 0,5 |
| 2 | compilación del pipeline + recarga de terminales | push `ea/**` → pipeline del EA (compila MetaEditor) → el watchdog recarga los terminales; comprobar `bridge/candles_<SYM>_W1.json` | ✅ desplegado (`e9c2e5c`), terminales recargados; `candles_EURUSD_W1.json` escrito a las 11:36–11:37 en los 11 bridges conectados (isa y FTMO desconectados a propósito); Estado 3.18 (`w1_*` en el tick, archivos W1 al arrancar y cada 60 s), Órdenes 2.26 (`LabelToPeriod("W1")`) | 1 | 0,25 |
| 3 | lint + build + vitest | `eslint src/features/chart src/features/journal src/lib` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 25 tests pasan; W1 en la barra, alertas, New Trade, sincronización, notificaciones y split layouts; vela W1 en curso desde `w1_*` (se salta si un EA antiguo no lo envía); W1 conserva sus velas de domingo (el filtro de fin de semana no se aplica a W1), hora en curso tomada del tick, solo líneas de inicio de año; temporalidad siguiente D1 ⇄ W1 | 2 | 0,75 |
| 4 | manual (validación del usuario) | push backend `85c18bc`, EA `e9c2e5c`, frontend `94316d7` | ✅ gráfico W1 igual que MT4 (mismas velas semanales, apertura en domingo, vela en curso); fila W1 en Settings › Data sincroniza con el EA de órdenes; "Only on W1" en el panel de indicadores; usuario: "ok" | 0,75 | 0,25 |
| 5 | manual | cerrar y archivar | ✅ | 0,1 | 0,1 |

**Total**: Est 5,35 SP · Real 1,85 SP. Calibración: añadir una temporalidad es sobre todo editar listas; el trabajo real fue el filtro de fin de semana del gráfico, que habría ocultado todas las velas W1.
