# 092 — Estrategias y variantes (backend) · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | prisma generate + migración en una copia | `prisma validate` · `prisma generate` · la migración ejecutada en producción dentro de `BEGIN … ROLLBACK` (no se guarda nada) | ✅ schema válido, cliente generado; `strategy_settings` = los de DEMO (pausa 22:45–01:00, spread 2×/10 m); variantes `darwinex` (From 23, Target off, sin pares apagados) y `demo` (From 23, Target 1,5R, 15 pares apagados) con cada cuenta apuntando a la suya. Darwinex (apagada) tenía la pausa hasta las 02:00: toma la de DEMO, 01:00 | 1 | 0,5 |
| 2 | lint + typecheck + test | `npm run lint` · `npm run typecheck` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 400 tests pasan (5 nuevos: composición, cuenta sin variante, pares mal formados, reparto, ida y vuelta; la suite del engine sin cambios sobre los ajustes compuestos); `PUT /engine/settings/:broker` reparte en cuenta, variante y estrategia en una transacción. Un test de tiempos de ficheros de candle-sync falló una vez y pasó al repetir (ajeno) | 2 | 0,75 |
