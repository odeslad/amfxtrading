# 092 — Estrategias y variantes (backend)

> Estado: **cerrada**
> Épica: [Estrategias](../../../../epics/strategies/es/concept.md), spec candidata 1

## Contexto
La sección de day trading tiene sus ajustes repartidos: cada cuenta del engine guarda From, Target, pares apagados, pausa y filtro de spread (`engine_account_settings`), mientras que la watchlist guarda broker, From, Target y pares en el dispositivo. La épica los agrupa en **estrategia → variantes → engine por cuenta**. Esta spec construye ese modelo en el servidor y pasa el engine a él, sin cambiar lo que opera. Idea guía: **la watchlist es el backtest del engine**: misma variante, mismos ajustes de estrategia; solo la ejecución (on/off, riesgo, ahorro de spread, filtro de spread en vivo) es propia del engine.

## Capas afectadas
- db · backend

## Historias de usuario
- Como trader, quiero que las reglas de day trading sean una estrategia con sus ajustes, para poder añadir más estrategias después.
- Como trader, quiero variantes con nombre (pares por broker, From, Target) que usen la watchlist y el engine, para que lo que veo y lo que se opera nunca difieran.

## Criterios de aceptación
- CA 1. El backend conoce un catálogo de tipos de estrategia en código; hoy solo **Day trading**, con su leyenda: tendencia y zona con EMA 24/48 de H1, señal con el cruce de EMA 12/24 de M5, stop en el stop de la señal, fin de día a las 23:00 de Madrid.
- CA 2. Day trading tiene **ajustes de estrategia** guardados en el servidor: pausa (desde / hasta) y filtro de spread (ratio / ventana), editables y compartidos por todas sus variantes.
- CA 3. Una estrategia tiene **variantes** guardadas en el servidor: nombre (único dentro de la estrategia), pares apagados por broker, hora From y Target.
- CA 4. Cada cuenta del engine apunta a una variante y conserva solo sus ajustes de ejecución: on/off, riesgo y ahorro de spread.
- CA 5. CUANDO corre la migración ENTONCES cada cuenta con ajustes se convierte en una variante con su nombre, con su From, Target y pares apagados actuales, asignada a ella; los ajustes de la estrategia toman la pausa y el filtro de spread de DEMO (por defecto si DEMO no tiene fila).
- CA 6. El engine opera con la variante de su cuenta (From, Target, pares apagados) y los ajustes de la estrategia (pausa, filtro de spread): las mismas señales que antes de la migración.
- CA 7. Una API lista las estrategias (tipo, leyenda, ajustes, variantes) y crea, edita y borra variantes; una variante en uso por una cuenta del engine no se puede borrar.
- CA 8. Hasta que el frontend se mueva (spec 094), las pantallas actuales del engine siguen funcionando: los endpoints de ajustes actuales leen y escriben a través de la variante de la cuenta y los ajustes de la estrategia.

## Fuera de alcance
- Watchlist y Stats por variante (spec 093); las pantallas de Desk (spec 094); la estrategia Swing. La watchlist y sus Stats aplicarán la pausa de la estrategia como el engine (spec 093); el filtro de spread queda solo en el engine, porque necesita el spread en vivo.
