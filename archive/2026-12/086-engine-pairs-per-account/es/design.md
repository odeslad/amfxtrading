# 086 — Pares del engine por cuenta · Diseño

## Enfoque
Guardar por cuenta los pares **apagados**, para que todos (también uno activado más tarde) empiecen encendidos.

## BD
- `engine_account_settings."pairsOff" TEXT[] NOT NULL DEFAULT '{}'` — migración escrita a mano; las filas existentes quedan con la lista vacía (todos encendidos).

## Backend
- `AccountSettingsValue.pairsOff: string[]`; `ACCOUNT_DEFAULTS.pairsOff = []`.
- `parseAccountSettings`: `pairsOff` obligatorio, array de textos no vacíos y sin repetir (máximo 64); no se comprueba contra los pares del broker, así que un par apagado y luego desactivado en Visibility no molesta.
- `settingsText`: añade "Pairs off: A, B" o "All pairs".
- `onEngineSignals`: tras la comprobación de `fromHour`, `if (settings.pairsOff.includes(symbol))` → salto "Pair off". La entrada de la señal anterior se cierra antes igualmente (AC 4).
- `GET /engine/settings` devuelve `pairsOff` con cada cuenta.

## Frontend
- `AccountSettings.pairsOff: string[]`.
- `EnginePairs` (nuevo, en `features/engine/`): los pares activos del broker desde `useVisibility` / símbolos del broker, como `Chip` (seleccionado = encendido), más "N of M on" y `LinkButton` All / None; `onChange({ pairsOff })`.
- `EngineAccountSettings`: una fila **Pairs** (apilada en móvil).
- `EngineAccountsTable`: una columna **Pairs** "encendidos / total".

## Maqueta
https://claude.ai/artifact/GHG97wXdFVYzND4nh35vhe — lista + detalle en escritorio, detalle en móvil.

## Riesgos
- El commit de BD y el de backend deben desplegarse juntos (el backend lee la columna nueva): subirlos en un mismo push de backend.
