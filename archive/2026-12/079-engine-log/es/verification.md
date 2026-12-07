# 079 — Log del engine · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1. [db] `engine_events` | generate + build + diff contra producción | `npx prisma generate` · `npm run build` · `npm run typecheck` · `prisma migrate diff --from-schema-datasource` (producción por el túnel) | ✅ pasa | El diff solo muestra `engine_events` y sus dos índices (`at desc`, `broker, at desc`). Migración `20261206160000_engine_events`. | 0,5 SP | 0,25 SP |
| 2. [backend] Eventos del engine | vitest + lint + typecheck + build | `npx vitest run` (381 pasan) · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ pasa | `engine/engine-events.ts`: guardar (línea de log + fila + oyente WS, nunca lanza), listar (broker, id `before`, límite 1–200), podar lo de más de 30 días (al arrancar y cada hora, con `FEATURE_WS_BROADCAST`). El engine guarda `open`, `place`, `fill`, `cancel`, `close`, `done`, `skip`, `reject`, `fail` con un detalle legible (lado, lotes, precios con los dígitos del par, ticket, motivo); un cierre ya no añade una segunda línea `done`. `PUT /engine/settings` guarda un evento `settings`; `GET /engine/events`; WS `engine_event`. 7 tests nuevos. | 2 SP | 1 SP |
| 3. [frontend] Log del engine | lint + build + vitest + prueba local | `npm run lint` · `npm run build` · `npx vitest run src/features/engine` (2 pasan) · local en 5174 contra 3001 | ✅ pasa | La sección Log carga bajo los ajustes, con el filtro de cuenta y el estado vacío. En local no se pudo guardar porque el `brokers.json` local no tiene DEMO; la línea `settings` en directo se comprueba en producción (tarea 4). | 2 SP | 1,5 SP |

## Cierre

- Tarea 4 — validación en producción: ✅ validada por el usuario el 2026-12-07 (ese día el engine operó DEMO: 36 operaciones). Est 0,25 SP · Real 0,25 SP.
- Tarea 5 — cierre y archivo: ✅. Est 0,25 SP · Real 0,25 SP.

**Total**: Est 5 SP · Real 3,25 SP. Calibración: la implementación llevó en torno al 61 % de lo estimado; la validación esperó a tener datos de mercado en vivo.
