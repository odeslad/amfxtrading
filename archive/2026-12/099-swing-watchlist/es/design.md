# 099 — Estrategia Swing y su watchlist · Diseño

## Enfoque
El histórico de swing de un par es corto: como mucho unas 8 000 velas de H1. Por eso el backtest de swing reproduce **todo el histórico de H1 de cada par** en una función pura. Vuelve a ejecutarse en cada cierre de H1 de ese par, y en todos los pares cuando cambian los ajustes. Las operaciones de un par se reconstruyen, nunca se parchean, así que la operación abierta, las cerradas y la regla de "ignorar cruces con una abierta" siempre cuadran.

### db
Tabla nueva `swing_trades`, una fila por operación, abierta o cerrada. Sus columnas:
- `id`, `broker`, `symbol`, `direction`;
- `d1Case` (`strong` | `normal`);
- `entryAt`, `entryPrice`, `stop`, `tp` (R, 0 = Off);
- `exitAt`, `exitPrice`, `exitReason` (`stop` | `tp` | `ema`), todas null mientras la operación está abierta;
- `r` (null mientras está abierta), `mfeR`, `periods` (clave de los ajustes con los que se calculó).

Índices: `(broker, symbol)` y `(exitAt)`.

Los ajustes reutilizan `strategy_settings` con la fila `swing`:
- `d1Fast/d1Slow` y `h1Fast/h1Slow` son las EMAs;
- `tpWithStrong` / `tpWithNormal` son los TP fuerte y normal;
- `spreadRatio/spreadWindow` son el filtro de spread;
- las columnas de M5, de los TP en contra y de la pausa quedan sin uso.

Las variantes reutilizan `strategy_variants` con `strategy = 'swing'`; su `fromHour` se ignora.

### backend
- **Catálogo.** `strategies/catalog.ts` gana un tipo `SWING` con su leyenda y `listed: false`; `GET /strategies` salta los tipos no listados hasta la spec 100. Al arrancar, `ensureSwing()` crea su fila de ajustes con los valores de swing (H1 20/50, D1 50/200, TP en Off) y una variante por defecto con todos los cruces, si no existen.
- **Reglas, puras.** `swing/swing-rules.ts` contiene `replaySwing(h1, d1, settings): SwingTrade[]`.
  - **Entrada.** En cada cierre de vela de H1, la EMA rápida cruzando la lenta, sin operación abierta, abre una operación si el estado D1 del último día cerrado (`d1StateOf`, spec 095) permite ese sentido. Alcista o alcista fuerte permiten compras; bajista o bajista fuerte, ventas.
  - **Stop y TP.** El stop es `signalStop` (spec 073) aplicado a H1, desde el cruce anterior. El TP es el fuerte si el estado D1 es fuerte; si no, el normal.
  - **Velas siguientes.**
    1. Primero se mira el stop (una vela que toca los dos cuenta como stop, criterio conservador).
    2. Después el TP: al precio del TP, R = el TP.
    3. Después la **salida por EMA**: la vela cierra al otro lado de la EMA lenta cuando la operación ya lleva al menos 2 mínimos diarios crecientes (máximos decrecientes en una venta). Se cuentan sobre las velas D1 cerradas desde el día de entrada, cada una frente al día anterior. No hace falta que sean seguidos.
  - **MFE.** Sigue al mejor precio antes de la salida.
- **Store.** `swing/swing-store.ts` mantiene al día las operaciones swing.
  - `rebuildPair(broker, symbol)` carga el histórico de H1 y las velas D1, los reproduce y sustituye las filas de ese par en una transacción.
  - En cada tick, el módulo de swing anota el bid. Un cambio de `h1_time` programa la reconstrucción de ese par 3 s después, como hace la watchlist.
  - `recomputeSwing()` reconstruye todos los pares con velas de H1, marcados con la clave de los ajustes. Se lanza cuando cambian las EMAs o los TP de swing, y al arrancar si ninguna fila coincide con la clave actual. Gana el más nuevo; un par que falla se anota en el log y conserva sus filas anteriores.
- **Ruta de ajustes.** `PUT /strategies/:id/settings` se separa por estrategia. Day trading conserva la reconstrucción en vivo y el recálculo de la spec 097. Swing valida sus pares de EMA, los guarda y lanza `recomputeSwing()` si cambiaron las EMAs o los TP. Un cambio de swing nunca toca la watchlist de day trading.
- **API.** Router `/swing` (autenticado):
  - `GET /swing/trades?from&to` devuelve las operaciones cerradas en el rango, de todos los brokers, para las Stats.
  - `GET /swing/open` devuelve las operaciones abiertas, cada una con su R y su MFE actuales según el último bid.
  - `GET /strategies/swing` devuelve sus ajustes y variantes por las rutas existentes; `strategyParam` ya acepta cualquier tipo del catálogo.

### Flujo de datos
Ticks → módulo swing (bid, cierre de H1) → `rebuildPair` → `swing_trades` → `/swing/*`. El contrato EA ↔ backend no cambia.

## Archivos
- db: `schema.prisma`, migración `swing_trades`.
- backend: `swing/swing-rules.ts` (+ test), `swing/swing-store.ts` (+ test), `swing/swing.ts` (gancho de ticks, operaciones abiertas), `routes/swing.ts` (+ test), `strategies/catalog.ts`, `strategies/store.ts` (`ensureSwing`), `routes/strategies.ts`, `index.ts`.

## Riesgos
- **"2 mínimos diarios crecientes"** (confirmado por el usuario): días, no necesariamente seguidos, cuyo mínimo supera al del día anterior, desde el día de entrada.
- **La profundidad de H1 cambia según el broker** (de 3 a 10 meses), así que las Stats mezclan profundidades. Las Stats por broker lo muestran.
- **Carga de la reconstrucción.** Una reconstrucción por par y hora son unos 250 pares × ≤ 8 000 velas, repartidos en el minuto siguiente a la hora.
