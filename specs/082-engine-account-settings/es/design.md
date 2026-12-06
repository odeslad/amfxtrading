# 082 — Ajustes del engine por cuenta · Diseño

## db
- Tabla nueva `engine_account_settings`: `broker` (text, PK), `on` (bool, por defecto false), `fromHour` (int, 23), `target` (float, 0), `spreadSaving` (bool, true), `riskPct` (float, 0,5), `pauseFrom` (int, 1365), `pauseTo` (int, 120), `spreadRatio` (float, 2), `spreadWindow` (int, 10), `updatedAt`. Columnas en camelCase como `engine_settings`.
- Migración escrita a mano: crear la tabla; insertar una fila por broker de `engine_settings.brokers` con los valores de hoy y `on = true`; después quitar de `engine_settings` todas las columnas salvo `id`, `on` (el interruptor general) y `updatedAt`.

## backend
- `engine.ts`: `getEngineSettings()` → `{ on }` (general); `getAccountSettings(broker)` → la fila o los valores por defecto (apagada). Una señal se opera cuando el general y la cuenta están encendidos; cada regla lee los valores de la cuenta.
- `routes/engine.ts`:
  - `GET /engine/settings` → `{ on, magic, accounts: [{ broker, on, fromHour, target, spreadSaving, riskPct, pauseFrom, pauseTo, spreadRatio, spreadWindow }] }`, una por broker de `brokers.json` (valores por defecto si no tiene fila), ordenadas por nombre.
  - `PUT /engine/settings` `{ on }`: el interruptor general; línea `settings` "Engine on/off".
  - `PUT /engine/settings/:broker`: los ajustes de la cuenta, validados como en la spec 080 (400; 404 si el broker no existe); upsert; línea `settings` con `broker` y "On · From 23:00 · Target 2R · Risk 0.5% · …".
- Contrato: la API de ajustes cambia de forma. El frontend sale justo después del backend; entre los dos despliegues la pantalla vieja no puede guardar.

## frontend
- `useEngineSettings`: carga la forma nueva; `setMaster(on)`, `changeAccount(broker, change)`; optimista, vuelve al valor guardado con un aviso si falla (como hoy).
- `EngineSettings.tsx`: `Section` general (Engine on/off + StatusDot); luego las cuentas en lista y los ajustes de la elegida:
  - `EngineAccountsTable`: una `Table` con una fila por cuenta (cuenta, punto On/Off, From, Target, Risk, No new trades, Spread, Saving); un clic elige la cuenta (fila elegida resaltada). En móvil, filas como tarjetas con el resumen en una línea.
  - `EngineAccountSettings`: una `Section` con el nombre de la cuenta elegida, su `Toggle` en las acciones y las filas de hoy (From, Target, Risk, No new trades, Spread filter, Spread saving). Escritorio: al lado de la lista (420 px); móvil: debajo de la lista.
  - Al cargar se elige la primera cuenta; la elección queda en la URL (`?account=`).
  - Debajo, como hoy, el `Hint` de la regla fija, el informativo y el log.
- Desaparecen los chips de Accounts (cada tarjeta tiene su interruptor).

## Riesgos
- La migración quita columnas: la copia va antes en la misma migración.
- Muchas cuentas: una fila corta por cuenta en la lista; solo la elegida muestra sus ajustes.

## Maqueta
https://claude.ai/artifact/K1m1aUg2r9GAaM2f85C8mJ — aprobada el 2026-12-06.
- Escritorio · interruptor general, lista de cuentas con un resumen por cuenta, DEMO elegida y sus ajustes al lado de la lista, regla fija debajo.
- Móvil · la lista como filas con el resumen en una línea, los ajustes de la cuenta elegida debajo.
