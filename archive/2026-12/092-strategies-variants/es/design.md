# 092 — Estrategias y variantes (backend) · Diseño

## Enfoque
Tres niveles en el servidor, leídos juntos en el mismo `AccountSettingsValue` que usa hoy el engine, para que sus decisiones no cambien:

```
estrategia (código: tipo, leyenda) ─┬─ strategy_settings (pausa, filtro de spread)
                                    └─ strategy_variants (nombre, fromHour, target, pairsOff por broker)
engine_account_settings (on, riskPct, spreadSaving, variantId) ──► variante
```

## BD (`backend/prisma`)
- `strategy_settings`: `strategy` (texto PK, `day-trading`), `pauseFrom`, `pauseTo`, `spreadRatio`, `spreadWindow`, `updatedAt`.
- `strategy_variants`: `id` serial, `strategy`, `name`, `fromHour`, `target`, `pairsOff` jsonb (`{ broker: [pares] }`), `updatedAt`; único `(strategy, name)`.
- `engine_account_settings.variantId` → `strategy_variants.id` (nullable, `ON DELETE RESTRICT`).
- **Migración de datos** (SQL a mano): `strategy_settings` desde la fila de `demo` (por defecto si no); una variante por cada fila de cuenta, con el nombre del broker, su `fromHour`, `target` y `{ broker: pairsOff }`; la cuenta apunta a ella.
- Una migración posterior borra las columnas movidas (`fromHour`, `target`, `pairsOff`, `pause*`, `spread*` salvo `spreadSaving`) cuando el código ya no las lea.

## Backend
- `strategies/catalog.ts`: los tipos en código — `day-trading`: nombre y líneas de leyenda (tendencia y zona EMA 24/48 de H1 · cruce EMA 12/24 de M5 · stop en el stop de la señal · fin de día 23:00 Madrid).
- `strategies/store.ts`: lee y escribe ajustes de estrategia y variantes; `accountSettings(broker)` compone cuenta + variante (su `pairsOff[broker]`) + ajustes de estrategia en el `AccountSettingsValue` de hoy; una cuenta sin variante usa los valores por defecto (apagada).
- `engine.ts`: `getAccountSettings` / `getAccountsSettings` usan el valor compuesto. Nada más cambia.
- **Compatibilidad** (CA 8): `GET /engine/settings` devuelve los valores compuestos; `PUT /engine/settings/:broker` reparte el cuerpo: ejecución a la cuenta, From / Target / sus pares a la variante de la cuenta (se crea, con el nombre del broker, si no tiene), pausa y filtro de spread a los ajustes de la estrategia (compartidos por todas las cuentas).
- **API nueva** para la spec 094:
  - `GET /strategies` → `[{ id, name, legend, settings, variants: [{ id, name, fromHour, target, pairsOff, accounts }] }]`
  - `PUT /strategies/:id/settings`
  - `POST /strategies/:id/variants` · `PUT /strategies/:id/variants/:variantId` · `DELETE …` (409 mientras una cuenta la use)
  - `PUT /engine/accounts/:broker` `{ on, variantId, riskPct, spreadSaving }`
  - WS `strategies` a todos los clientes tras cada cambio; cada cambio queda en el log del engine como hoy.
- La validación reutiliza las listas de opciones actuales (`engine-rules.ts`, `STATS_TARGETS`).

## Riesgos
- Desde la pantalla antigua, cambiar la pausa o el filtro de spread de una cuenta ahora lo cambia para todas (son de la estrategia). Hoy solo opera DEMO, así que no cambia nada visible.
- La migración debe conservar los valores de cada cuenta: se comprueba comparando `GET /engine/settings` antes y después en producción.

## Maqueta
No aplica: solo backend.
