# 069 — Week y Month P&L, y columnas de Accounts · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real |
|---|---|---|---|---|---|
| 1 | build | `npx prisma generate` · `npm run build` | ✅ | Cliente generado, tsc limpio. Columna `TEXT[] DEFAULT ARRAY[]::TEXT[]` como `hiddenBrokers` (las listas de Prisma no generan NOT NULL, así `migrate diff` sale vacío) | 0.5 / 0.25 — copiado el patrón de la spec 024 |
