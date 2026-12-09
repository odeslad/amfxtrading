# 094 — Una lista de pares por variante · Verificación

| Tarea | Mecanismo | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|
| 1 | prisma generate + ensayo | ✅ | `prisma generate` ok. Ensayada en producción en `BEGIN … ROLLBACK`: la única variante que queda (demo, id 2, usada por demo encendida y darwinex apagada) recibe 6 pares —AUDUSD, EURUSD, GBPUSD, NZDUSD, USDCAD, USDJPY— de la lista del broker demo. La variante darwinex ya no existe (la borró el usuario), así que el caso de "21 pares" no se dio. | 0,75 | 0,5 |
| 2 | lint + typecheck + test | ✅ | `npm run lint`, `npm run typecheck` y `npm run build` limpios; vitest 399 (el test inestable de pipe-reader pasó al repetirlo). Tests nuevos: compose con `pairs`, `parseVariant` rechaza lista vacía, un par que no es cruce y un par repetido, el engine opera `EURUSD.r` si EURUSD está en la variante, un par fuera de la variante se descarta. Quitados `PUT /engine/settings/:broker`, `parseAccountSettings`, `settingsText`, `saveAccountSettings` y `splitAccountSettings`; `GET /engine/settings` conserva `pairsOff`, derivado como los cruces fuera de la variante. | 1,5 | 1 |
| 3 | prisma generate + build | ✅ | `prisma generate`, `npm run build` y `npm run typecheck` limpios; ya nada lee `pairsOff` de la tabla. | 0,25 | 0,1 |
