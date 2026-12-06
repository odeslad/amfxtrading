# 077 — Engine de la watchlist: núcleo · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1. [db] Migración y modelos | generate + build + diff contra producción | `npx prisma generate` · `npm run build` · `npm run typecheck` · `prisma migrate diff --from-schema-datasource` (producción por el túnel) | ✅ pasa | El diff solo muestra `engine_settings` y `engine_entries` con sus índices. Configuración por defecto: apagado, brokers `{demo}`, From 23, Target 0, ahorro del spread activo. Acordado durante la tarea: la marca del engine es un icono azul de engranaje en vez de una etiqueta ENG (maqueta y spec actualizadas). | 1 SP | 0,5 SP |
| 2. [backend] `sendCommand` | vitest + lint + typecheck + build | `npx vitest run` (350 pasan) | ✅ pasa | `bridge/send-command.ts` guarda la cola por broker y devuelve el resultado (resultado, timeout con vigilancia tardía, error de escritura); `POST /commands` mantiene encima su 202, avisos WS y logs. 4 tests nuevos: resultado, timeout, error de escritura, un comando a la vez por broker. | 2 SP | 0,75 SP |
