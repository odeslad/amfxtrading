# 094 — Una lista de pares por variante

> Estado: **borrador**
> Sigue a: [092 · estrategias y variantes](../../../archive/2026-12/092-strategies-variants/es/requirements.md), [093 · estrategias en Desk](../../093-desk-strategies/es/requirements.md)

## Contexto

Desde la spec 092 una variante guarda sus pares **por broker** (`pairsOff: { broker: [pares] }`). En producción esto se lee mal: dos cuentas con la misma variante muestran pares distintos (demo 6 / 21, darwinex 0 / 21) y el panel de variantes enseña un bloque de pares por broker. El modelo del usuario es más simple: una variante elige sus pares, su From y su Target y no sabe de brokers; una cuenta opera los pares de su variante que tenga su broker. La watchlist lee la misma lista en cualquier broker.

## Capas afectadas
- db · backend · frontend

## Historias de usuario
- Como operador, quiero que una variante tenga una sola lista de pares elegidos, para que todas las cuentas que la usan operen los mismos pares.
- Como operador, quiero que la watchlist muestre los pares de la variante en el broker que mire, para que siga siendo el backtest del engine.

## Criterios de aceptación
- CA 1. CUANDO se crea o edita una variante ENTONCES guarda una lista de pares **elegidos** (sin broker), al menos uno, de los 21 cruces de AUD, CAD, EUR, GBP, JPY, NZD y USD.
- CA 2. CUANDO el engine recibe una señal ENTONCES la opera solo si el par está en la variante de la cuenta; si no, registra "Pair off" como hoy.
- CA 3. CUANDO corre la migración ENTONCES cada variante conserva los pares que estaban encendidos para el broker de la cuenta que la usa — la cuenta encendida si la usan varias (demo: sus 6; darwinex: los 21); una variante sin cuenta conserva los pares encendidos en todos los brokers que listaba (los 21 si no había ninguno apagado).
- CA 4. CUANDO se abre el panel de variantes ENTONCES muestra un solo bloque de pares (los 21 cruces) para la variante.
- CA 5. CUANDO Engine › Settings lista las cuentas ENTONCES la columna Pairs muestra los pares elegidos de la variante que existen en el broker de la cuenta sobre los pares activos del broker, y lista solo los brokers visibles.
- CA 6. CUANDO la watchlist y sus Stats leen una variante ENTONCES se quedan solo con las señales de los pares de la variante, en todos los brokers.
- CA 7. CUANDO se llama al guardado antiguo por cuenta `PUT /engine/settings/:broker` ENTONCES ya no existe (404); `GET /engine/settings` mantiene su forma con `pairsOff` derivado de la variante.
- CA 8. Arreglos pendientes de la validación de la 093: los botones New / Delete del panel de variantes quedan separados de los pares; la ayuda de Variant nombra el lápiz con palabras.

## Fuera de alcance
- Pares que no sean los 21 cruces.
- Variantes por broker o por cuenta.
- La estrategia Swing.
