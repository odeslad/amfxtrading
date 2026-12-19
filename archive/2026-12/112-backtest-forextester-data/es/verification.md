# 112 — Histórico de Forex Tester en Backtest · Verificación

## Tarea 1 — `services/forextester.ts` · ✅ pasa

- **Mecanismo:** vitest + lint + typecheck + build.
- **Comandos** (en `backend/`): `npx vitest run src/services/forextester.test.ts` · `npm run lint` · `npm run typecheck` · `npm run build` · `npx vitest run`.
- **Evidencia:** pasan los 29 tests del archivo nuevo (una línea buena, 12 tipos de línea mala, el desfase a los dos lados de los cambios de marzo y noviembre y en 2015, las dos horas comprobadas contra FTMO, la semana que abre el lunes a las 00:00 en las dos estaciones, bloques H4 desde las 00:00, una D1 por fecha sin domingo, W1 en el domingo anterior a su lunes, grupos cortos conservados, la entrada sin tocar, velas desordenadas rechazadas). Lint limpio, typecheck OK, build OK, la suite entera pasa: 538 tests en 59 archivos.
- **Est vs Actual:** 2 SP vs 1 SP — tres funciones puras pequeñas, sin sorpresas en los archivos.

## Tarea 2 — `scripts/load-forextester.ts` · ✅ pasa

- **Mecanismo:** build + ejecución de prueba sobre los archivos reales (no se escribe en ninguna base de datos).
- **Comandos** (en `backend/`): `npm run lint` · `npm run build` · `npx tsx scripts/load-forextester.ts --dry-run` · lo mismo sobre una carpeta con solo el archivo de 15 minutos · lo mismo sobre una carpeta cuyo archivo de 15 minutos termina con una línea con el máximo bajo el mínimo · una comprobación puntual de las velas convertidas.
- **Evidencia:**
  - Ejecución de prueba sobre `data/forextester/five`: 871 723 velas M5, 290 623 M15, 72 665 H1, 18 570 H4, 3 102 D1 y 623 W1; M5 del 2015-01-02 00:00 al 2026-12-01 01:55 en hora guardada; W1 del 2014-12-28 al 2026-11-29.
  - Ninguna vela H1, H4 o D1 en sábado o domingo en los doce años, y todas las W1 en domingo: la regla del desfase se cumple en todos los cambios de hora de los archivos. H4 solo a las 00, 04, 08, 12, 16 y 20.
  - H1 guardada 2026-07-06 08:00 = 1,14328 / 1,14332 / 1,14228 / 1,14235 y 2026-01-19 09:00 = 1,16277 / 1,16412 / 1,16229 / 1,16259, las líneas comprobadas en el diseño (FTMO: 1,1433 / 1,14332 / 1,14229 / 1,14237 y 1,16282 / 1,16415 / 1,1623 / 1,1626).
  - D1 construida para el 2026-07-06 = 1,14378 / 1,1445 / 1,14083 / 1,14411; la D1 guardada de FTMO de ese día = 1,1433 / 1,14449 / 1,14085 / 1,14404.
  - Carpeta sin los archivos de 5 minutos y 1 hora: se detiene con los dos nombres, salida 1. Línea mala: se detiene con `eurusd_15m.csv line 51: high and low do not contain the candle`, salida 1.
  - `git check-ignore` confirma que `data/forextester/` queda ignorado. Lint limpio, build OK.
- **Nota:** `tsc -p scripts/tsconfig.json` da TS6059 (`rootDir`) en todos los scripts que importan de `src/`, incluidos los que ya existían; no forma parte de las comprobaciones y los scripts se lanzan con `tsx`.
- **Est vs Actual:** 1,5 SP vs 1 SP.

## Tarea 3 — proveedores de datos fuera de Swing y de la watchlist, spread · ✅ pasa

- **Mecanismo:** vitest + lint + typecheck + build, más las dos consultas filtradas lanzadas en solo lectura contra producción.
- **Comandos** (en `backend/`): `npm run lint` · `npm run typecheck` · `npm run build` · `npx vitest run` · un script puntual por el túnel con las dos consultas, con y sin el filtro.
- **Evidencia:** la suite pasa, 545 tests en 60 archivos (7 nuevos: `isDataProvider`; `swingPairs()` sin el proveedor; `missingDays()` pasa los proveedores a las dos formas de su consulta; `firstSpread` sin ningún broker, con uno, con varios en los dos órdenes y con uno de ticks antiguos). Lint limpio, typecheck OK, build OK. Contra producción, en solo lectura: la consulta de días responde los mismos 10 días desde el 10-dic con y sin el filtro, y la de pares los mismos 13 pares el 17-dic — el SQL es válido y no cambia nada mientras el proveedor no tenga velas.
- **Desviaciones recogidas en el documento de diseño:** el módulo es `src/services/data-providers.ts` (`src/config.ts` es un archivo); se encontró y filtró una tercera lista, `candleDaysSince()` del almacén de la watchlist.
- **Sin test propio:** el filtro `notIn` de `replayPairsOfDay()` (la función es privada y su archivo de tests anula la base de datos); es el filtro tipado de Prisma comprobado con la consulta de producción de arriba.
- **Est vs Actual:** 1,5 SP vs 1,25 SP.

## Tarea 4 — `forextester` en el selector de Backtest · ✅ pasa (build) · 🕐 comprobación manual trasladada a la tarea 5

- **Mecanismo:** build; la comprobación manual en el stack local la trasladó el usuario a producción (19-dic-2026): en la tarea 5 el frontend se despliega antes de cargar las velas y el selector se mira ahí.
- **Comandos** (en `frontend/`): `npm run build` · `npm run lint`.
- **Evidencia hasta ahora:** build OK, lint limpio. `BacktestPage.tsx` pide `GET /symbols?broker=forextester` con el hook `useChartSymbols` que ya existía y añade `forextester` a la lista de brokers solo cuando la respuesta trae pares; el nombre es la constante `BACKTEST_PROVIDER` de `features/backtest/provider.ts`. Producción no tiene hoy velas de `forextester` (la lista de brokers con H1 de la comprobación del diseño), así que esa petición responde una lista vacía.
- **Pasos manuales (en la tarea 5, en producción, antes de la carga):** abrir Backtest: el selector de broker enseña solo los brokers reales, en el mismo orden que antes, y una sesión guardada se abre como antes.
- **Est vs Actual:** 0,75 SP vs 0,25 SP — una llamada a un hook y una lista; sin stack local.

## Tarea 5 — deploy, carga y validación en producción · ✅ pasa (validado por el usuario el 19-dic-2026)

- **Mecanismo:** manual (validación del usuario), después de las comprobaciones de deploy y carga de abajo.
- **Deploy del backend:** ningún pipeline en marcha; push `d691b5a1..c81d25f0` (los dos commits de cierre de la spec 111, la spec y las tareas 1 a 3); pipeline 50457847065 ✅ en 3 min 5 s; `/health` degraded solo por solidary isa; `/version` backend 404.
- **Deploy del frontend:** push `c81d25f0..a1f73163`, pipeline ✅ en 1 min 50 s. El usuario confirmó, antes de la carga, que el selector de Backtest enseñaba solo los brokers reales (la comprobación manual de la tarea 4).
- **Carga:**
  - Primer intento, desde el PC por un túnel SSH: el servidor cerró la conexión a los 90 segundos aproximadamente. La transacción quedó abierta en el servidor (`idle in transaction`) y se cerró con `pg_terminate_backend`; no se escribió nada (0 velas de `forextester`, los 13 brokers reales con los mismos números).
  - Segundo intento, en el servidor como proceso suelto: murió al cerrarse la sesión SSH que lo lanzó. Nada escrito.
  - Tercer intento ✅: los tres CSV copiados a `C:\amfxtrading\data\forextester\five` (SHA-256 igual al de los archivos locales), ejecución de prueba en el servidor con los mismos números, y la carga con la sesión abierta: 871 723 M5, 290 623 M15, 72 665 H1, 18 570 H4, 3 102 D1, 623 W1.
  - Segunda ejecución ✅ en 108 s: los mismos seis números, sin transacciones abiertas.
- **Los demás brokers sin tocar:** velas por broker anteriores al 19-dic, contadas antes del primer intento y después de cada ejecución: idénticas en los 13 brokers reales.
- **Horas contra FTMO** (H1, mismo máximo y mínimo con 1,5 pips de margen, cinco días desde cada lunes): 20-oct-2025 116 de 117 · 27-oct-2025 (Europa ya cambiada, Nueva York no) 115 de 117 · 3-nov-2025 118 de 118 · 2-mar-2026 114 de 118 · 9-mar-2026 (Nueva York ya cambiada, Europa no) 114 de 117 · 30-mar-2026 113 de 117 · 6-jul-2026 117 de 120. Desplazadas una hora a cualquier lado, las mismas semanas coinciden en 4 a 16 horas.
- **D1 contra FTMO**, semana del 9-mar-2026: máximos y mínimos iguales hasta el cuarto decimal los cinco días. La apertura del lunes difiere (1,15241 frente a 1,15442): `forextester` empieza esa semana a las 03:00 y FTMO a las 00:00, la limitación aceptada en el diseño.
- **Ajeno a la spec, visto en el deploy:** `/version` respondió `"ea": 0` (la cuenta de commits de `ea` falló en ese arranque; el aviso está en el log 6 veces en unos mil arranques). Un reinicio del backend, pedido por el usuario, lo devolvió a 53. Se propuso un arreglo aparte de esta spec.
- **Desviación:** el cargador se lanza en el servidor, no por el túnel (recogido en el diseño).
- **Pasos para el usuario:** Backtest › `forextester` el último en el selector de broker con EURUSD · una fecha escrita de 2016 y Random arrancan sesión · el gráfico diario no tiene velas de domingo y sus horas coinciden con las de un broker real en un día reciente · un lunes anterior a julio de 2026 no dibuja hueco · abrir una posición, avanzar, guardar, recargar y reabrir · `forextester` no aparece en Charts, Journal › Accounts, Settings › Data y Visibility, Swing ni Watchlist.
- **Validación del usuario:** confirmada en la app desplegada el 19-dic-2026 («cuadra»).
- **Est vs Actual:** 1,5 SP vs 1,75 SP — dos intentos fallidos de la carga antes de lanzarla en el servidor.

## Tarea 6 — cierre · ✅ pasa

- Builds finales: `backend` `npm run build` OK · `frontend` `npm run build` OK.
- **Est vs Actual:** 0,25 SP vs 0,25 SP.

## Est vs Actual

| Tarea | Est | Actual |
|---|---|---|
| 1. Leer los archivos en hora de broker | 2 | 1 |
| 2. Cargador | 1,5 | 1 |
| 3. Fuera de Swing y de la watchlist, spread | 1,5 | 1,25 |
| 4. Selector de Backtest | 0,75 | 0,25 |
| 5. Deploy, carga y validación | 1,5 | 1,75 |
| 6. Cierre | 0,25 | 0,25 |
| **Total** | **7,5** | **5,5** |

**Calibración:** las funciones puras sobre un formato de archivo ya comprobado en el diseño cuestan la mitad de lo estimado; una escritura masiva en producción cuesta más que su estimación hasta que se ha lanzado una vez.

## Desviaciones acordadas

- Archivos de 5 decimales de `data/forextester/five` en vez de los de 4 decimales dados al principio; solo se leen M5, M15 y H1, y H4, D1 y W1 se construyen.
- Sin maqueta: aprobado por el usuario, el selector gana una opción.
- `src/services/data-providers.ts` en vez de `src/config/data-providers.ts`; una tercera lista filtrada (`candleDaysSince()`).
- La comprobación manual de la tarea 4 se hizo en producción, antes de la carga.
- El cargador se lanza en el servidor, no por el túnel.

## Queda pendiente

- Faltan las dos o tres primeras horas de cada semana hasta junio de 2026 (limitación aceptada de los archivos).
- `/version` puede responder `"ea": 0` tras un arranque; se propuso un arreglo aparte de esta spec.
- `scripts/import-histdata.ts` carga histórico de terceros en brokers reales, contra la regla de hoy; quitarlo es decisión del usuario.
- Los tres CSV se quedan en el servidor en `C:\amfxtrading\data\forextester\five` para una recarga futura.
