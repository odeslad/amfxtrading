# 094 — Una lista de pares por variante · Verificación

| Tarea | Mecanismo | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|
| 1 | prisma generate + ensayo | ✅ | `prisma generate` ok. Ensayada en producción en `BEGIN … ROLLBACK`: la única variante que queda (demo, id 2, usada por demo encendida y darwinex apagada) recibe 6 pares —AUDUSD, EURUSD, GBPUSD, NZDUSD, USDCAD, USDJPY— de la lista del broker demo. La variante darwinex ya no existe (la borró el usuario), así que el caso de "21 pares" no se dio. | 0,75 | 0,5 |
