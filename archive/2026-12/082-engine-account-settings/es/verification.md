# 082 — Ajustes del engine por cuenta · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1. [db] `engine_account_settings` | generate + diff contra producción + ensayo | `npx prisma generate` · `prisma migrate diff --from-schema-datasource` (producción) · la migración ejecutada en una transacción deshecha en producción | ✅ pasa | El diff es la tabla nueva y las columnas quitadas; la migración añade la copia en medio. Ensayo: `demo` encendida, From 23:00, Target 2R, Risk 0,5 %, pausa 22:45–02:00, spread 2×/10m; `engine_settings` queda con `id`, `on`, `updatedAt`. Este commit solo compila con la tarea 2 (el código viejo lee las columnas quitadas): los dos van en el mismo push. | 0,5 SP | 0,5 SP |
| 2. [backend] Ajustes por cuenta | vitest + lint + typecheck + build | `npx vitest run` (390 pasan) · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ pasa | `getMasterOn`, `getAccountsSettings`, por defecto apagada; una señal solo se opera con el general y la cuenta encendidos. `GET /engine/settings` → `{ on, magic, accounts[] }` para cada broker; `PUT /engine/settings` el general; `PUT /engine/settings/:broker` (400 / 404), línea de log con el broker. Tests nuevos: general apagado, cuenta apagada, parseo de general/cuenta. | 2 SP | 1 SP |
| 3. [frontend] Lista de cuentas + cuenta elegida | lint + build | `npm run lint` · `npm run build` | ✅ pasa | `useEngineSettings` (guardado del general y por cuenta, vuelta atrás con aviso); `EngineAccountsTable` (una fila por cuenta, el nombre la elige, fila elegida resaltada, apagadas atenuadas; en móvil tarjetas con el resumen en una línea); `EngineAccountSettings` al lado de la lista (420 px), debajo por debajo de 1024 px; la elección queda en `?account=`. Se prueba en producción (tarea 4): la tabla solo existe tras el despliegue del backend. | 1,5 SP | 1 SP |

## Cierre

- Tarea 4 — validación en producción: ✅ validada por el usuario el 2026-12-07 (ese día el engine operó DEMO: 36 operaciones). Est 0,25 SP · Real 0,25 SP.
- Tarea 5 — cierre y archivo: ✅. Est 0,25 SP · Real 0,25 SP.

**Total**: Est 4,5 SP · Real 3 SP. Calibración: la implementación llevó en torno al 63 % de lo estimado; la validación esperó a tener datos de mercado en vivo.
