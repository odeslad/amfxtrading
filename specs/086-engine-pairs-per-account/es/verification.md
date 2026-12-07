# 086 — Pares del engine por cuenta · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | prisma generate + migrate diff contra producción + simulacro + build | `prisma generate` · `prisma migrate diff --from-schema-datasource` · migración dentro de BEGIN/ROLLBACK en producción · `npm run build` | ✅ el diff solo muestra `ADD COLUMN "pairsOff" TEXT[] DEFAULT ARRAY[]::TEXT[]` (admite nulos, como Prisma trata las listas; la migración coincide); simulacro OK, la fila `demo` queda con `{}`; build OK | 0,25 | 0,25 |
| 2 | vitest + lint + typecheck + build | `npm run lint` · `npm run typecheck` · `npm run build` · `npm test` | ✅ limpio; pasan 391 de 392, el test de tiempos de `pipe-reader` (inestable, ya conocido) falló bajo carga y pasa solo; tests nuevos: validación de `pairsOff`, texto del log, salto "Pair off" con la operación abierta cerrada igual en la siguiente señal | 1 | 0,5 |
| 3 | lint + build + vitest | `eslint src/features/engine` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; pares desde los símbolos activos del broker (Visibility) | 1,5 | 0,5 |
