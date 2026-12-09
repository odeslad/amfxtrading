# 094 — Una lista de pares por variante · Diseño

## Enfoque

La variante guarda los pares que **opera** como una lista de cruces de seis letras (`["EURUSD", …]`), sin broker. Todo lo que leía "los pares apagados de la variante para este broker" pasa a leer "¿está este par en la variante?". Los 21 cruces son una lista fija compartida por backend y frontend.

## Flujo de datos

```
panel de variantes ── PUT /strategies/:id/variants/:vid { pairs } ──► strategy_variants.pairs
                                                                         │
engine (señal en broker B, par P) ◄── compose: activo salvo P ∉ pairs ───┘
watchlist / stats ◄── GET /strategies (variant.pairs) ── filtra filas por P ∈ pairs
```

## Por capa

**db** — `strategy_variants.pairs jsonb NOT NULL` sustituye a `pairs_off`. Migración a mano:
1. añadir `pairs`;
2. llenarla con los 21 cruces menos los pares apagados del broker que decide (CA 3): el de la cuenta encendida que usa la variante; si no, el de cualquier cuenta que la use; si no, la unión de las listas de todos los brokers;
3. borrar `pairs_off`.
Ensayada antes en producción dentro de `BEGIN … ROLLBACK`, como en la 092.

**backend**
- `strategies/catalog.ts`: `CROSSES` (los 21 pares) y `crossOf(symbol)` (seis primeras letras en mayúsculas), para que un sufijo del broker (`EURUSD.r`) siga casando.
- `routes/strategies.ts`: cuerpo de variante `{ name, fromHour, target, pairs }`; `pairs` = cruces únicos, de 1 a 21. `GET /strategies` devuelve `pairs`.
- `strategies/account-settings.ts`: `composeAccountSettings` conserva el campo `pairsOff` para `GET /engine/settings` y el engine, ahora derivado como `CROSSES − pairs`; se quitan `pairsOffOf`, `splitAccountSettings` y `PairsOffByBroker`.
- `engine/engine.ts`: el descarte compara `crossOf(symbol)` con los pares de la variante (el log "Pair off" no cambia).
- `routes/engine.ts` + `strategies/store.ts`: se quitan `PUT /engine/settings/:broker`, `parseAccountSettings` y `saveAccountSettings` (nadie los llama desde la 093).

**frontend**
- `lib/useStrategies.ts`: `Variant.pairs: string[]`; igual en `VariantInput`.
- `features/strategies/crosses.ts`: `CROSSES` e `inVariant(variant, symbol)` (con `sameSymbol`).
- `VariantsPanel`: un solo `PairPicker` sobre `CROSSES` (`pairsOff` = cruces no elegidos); New / Delete separados 16 px (ya hecho en local).
- `EngineAccountsTable`: Pairs = pares elegidos activos en el broker / pares activos del broker; solo brokers visibles. Ayuda de `EngineSettings`: "edit them with the pencil above".
- `WatchlistPage`, `WatchlistStats`: `inVariant` en lugar de `isPairOff`; se quita `pairsFilter.ts`.

## Contrato y despliegue

La API de variantes cambia de forma (`pairsOff` → `pairs`): el backend sale primero y, durante los minutos hasta que se despliega el frontend, guardar pares desde la página antigua falla con 400 (leer sigue funcionando: la página antigua ignora el campo nuevo y muestra todos los pares encendidos). Sin cambios en el EA.

## Maqueta

Artboard 2 de la maqueta de la 093 (https://claude.ai/artifact/2mRdKhSDbiUNxUBanLFwJG) con un solo bloque de pares en lugar de uno por broker; se actualiza antes de la tarea de frontend.

## Riesgos
- Una variante guardada sin pares pararía el engine en esa cuenta: la API rechaza la lista vacía.
- Símbolos con sufijo del broker: se casan por sus seis primeras letras en los dos lados.
