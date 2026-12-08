# 093 — Desk por estrategia (frontend) · Diseño

## Enfoque
Solo frontend, sobre la API de la spec 092 (`GET /strategies`, `PUT /strategies/:id/settings`, CRUD de variantes, `PUT /engine/accounts/:broker`, WS `strategies`).

- **`lib/useStrategies.ts`**: carga `/strategies`, recarga con el WS `strategies` y en el resync; expone las estrategias, `saveSettings`, `createVariant`, `updateVariant`, `deleteVariant` (409 → las cuentas que la usan).
- **`features/strategies/`**:
  - `strategyRules.ts`: `inPause(crossAt, pauseFrom, pauseTo)`, el `inOpeningHours` del engine en el front (mismo reloj del día, fin de sesión 22:45), con tests.
  - `StrategyBar`: selector de estrategia (hoy una opción) + chips de leyenda (del catálogo, más pausa y filtro de spread); en móvil la leyenda se abre con un enlace "Rules".
  - `VariantPicker`: `Select` con las variantes de la estrategia ("nombre · From · Target") + botón ✎; la elección se guarda en el dispositivo (`desk.variant`).
  - `VariantsPanel` (`SidePanel` ancho): selector de variante, nombre, From, Target, cuentas que la usan, `PairPicker` por broker, New / Delete; debajo, los ajustes de la estrategia (pausa, filtro de spread) con la nota de que solo aplican al engine. Guardado automático como en Settings (por campo).
- **Watchlist** (`WatchlistPage`, `WatchlistStats`, `statsMath`): From / Target / pares salen de la variante elegida; las señales en la pausa se saltan (la fila muestra "· n in pause"); se van las claves de dispositivo `watchlist.from`, `watchlist.target`, `watchlist.pairsOff`; el broker queda como filtro de vista. `SignalDetailPanel` recibe el From / Target de la variante.
- **Engine** (`EngineSettings`, `EngineAccountsTable`, `EngineAccountSettings`, `useEngineSettings`): la barra arriba con ✎; una cuenta tiene on/off, variante (Select), riesgo y ahorro de spread, guardados con `PUT /engine/accounts/:broker`; la tabla muestra la variante en lugar de From / Target / pausa / spread / pares.
- `WatchlistPairsFilter` y `pairsFilter.ts` se quitan si nada más los usa (`PairPicker` sigue en shared/ui).

## Riesgos
- Engine Stats compara con la R de la lista bajo el Target de cada cuenta: sin cambios (lee las señales guardadas y el Target de la variante de la cuenta por el backend).

## Maqueta
https://claude.ai/artifact/2mRdKhSDbiUNxUBanLFwJG — aprobada ("lo veremos en prod"). Vistas: 1 Watchlist con franja de estrategia y selector de variante · 2 panel de variantes y ajustes de estrategia · 3 Engine › Settings con variante por cuenta · 4 móvil.
