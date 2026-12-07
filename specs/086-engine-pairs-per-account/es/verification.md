# 086 — Pares del engine por cuenta · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | prisma generate + migrate diff contra producción + simulacro + build | `prisma generate` · `prisma migrate diff --from-schema-datasource` · migración dentro de BEGIN/ROLLBACK en producción · `npm run build` | ✅ el diff solo muestra `ADD COLUMN "pairsOff" TEXT[] DEFAULT ARRAY[]::TEXT[]` (admite nulos, como Prisma trata las listas; la migración coincide); simulacro OK, la fila `demo` queda con `{}`; build OK | 0,25 | 0,25 |
