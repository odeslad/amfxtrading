# 092 — Estrategias y variantes (backend) · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | prisma generate + migración en una copia | `prisma validate` · `prisma generate` · la migración ejecutada en producción dentro de `BEGIN … ROLLBACK` (no se guarda nada) | ✅ schema válido, cliente generado; `strategy_settings` = los de DEMO (pausa 22:45–01:00, spread 2×/10 m); variantes `darwinex` (From 23, Target off, sin pares apagados) y `demo` (From 23, Target 1,5R, 15 pares apagados) con cada cuenta apuntando a la suya. Darwinex (apagada) tenía la pausa hasta las 02:00: toma la de DEMO, 01:00 | 1 | 0,5 |
