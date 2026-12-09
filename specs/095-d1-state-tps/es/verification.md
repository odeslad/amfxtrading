# 095 — Estado D1 y un TP por caso · Verificación

| Tarea | Mecanismo | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|
| 1 | prisma generate + build + ensayo | ✅ | `prisma generate` y `npm run build` ok. Ensayada en producción en `BEGIN … ROLLBACK`: los tres `ALTER TABLE` se aplican; day-trading recibe sus cuatro TP en 0 (Off); 10 321 señales guardadas, ninguna con sentido todavía (la tarea 2 las rellena). | 0,5 | 0,25 |
