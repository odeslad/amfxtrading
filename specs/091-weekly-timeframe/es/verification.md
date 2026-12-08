# 091 — Temporalidad semanal (W1) · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + typecheck + test | `npm run lint` · `npm run typecheck` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 395 tests pasan (cierre W1, W1 ausente en EAs antiguos, objetivo por defecto W1, listas de sincronización); `w1_*` opcional en `TickData`; el test de tiempos del named pipe falló una vez con carga y pasó en las dos repeticiones (ajeno) | 1,5 | 0,5 |
| 2 | compilación del pipeline + recarga de terminales | push `ea/**` → pipeline del EA (compila MetaEditor) → el watchdog recarga los terminales; comprobar `bridge/candles_<SYM>_W1.json` | 🕐 pendiente de despliegue y comprobación; Estado 3.18 (`w1_*` en el tick, archivos W1 al arrancar y cada 60 s), Órdenes 2.26 (`LabelToPeriod("W1")`) | 1 | 0,25 |
