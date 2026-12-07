# 079 — Log del engine

> Estado: **cerrada**
> Sigue a [077-watchlist-engine-core](../../077-watchlist-engine-core/es/requirements.md); épica [watchlist-autotrader](../../../../epics/watchlist-autotrader/es/concept.md), spec candidata 2.

## Contexto
El engine (spec 077) escribe una línea `[ENGINE]` por acción en el log del backend: abrió, puso una límite, se llenó, canceló, cerró, se saltó una señal (spread, horario, sin precio), rechazo, la soltó tras un cambio a mano. Esas líneas solo están en el archivo de log del servidor, así que el trader no puede ver desde la app qué hizo el engine. Esta spec guarda cada acción y la muestra bajo los ajustes del engine, en vivo.

## Capas afectadas
- db · backend · frontend

## Historias de usuario
- Como trader, quiero ver bajo los ajustes del engine qué hizo y por qué, para seguirlo sin pedir el log del servidor.
- Como trader, quiero que las acciones nuevas aparezcan al momento, para verlo trabajar.

## Criterios de aceptación
- CA 1. CUANDO el engine actúa (abre, pone, se llena, cancela, cierra, termina, salta, rechazo, cambio de ajustes) ENTONCES la acción se guarda con su hora, cuenta, par, hora de la señal, acción y detalle (lotes, precio, ticket, motivo).
- CA 2. CUANDO abro Desk › Engine ENTONCES, bajo los ajustes, veo las últimas acciones, la más reciente arriba: hora (Madrid), cuenta, par (verde en compra, rojo en venta si se sabe), acción y detalle.
- CA 3. CUANDO el engine actúa con la pantalla abierta ENTONCES la línea nueva aparece arriba sin recargar.
- CA 4. CUANDO hay más acciones de las mostradas ENTONCES puedo cargar las anteriores.
- CA 5. CUANDO aún no hay acciones ENTONCES un estado vacío lo dice.
- CA 6. CUANDO una acción tiene más de 30 días ENTONCES se borra.
- CA 7. CUANDO filtro por cuenta ENTONCES solo se ven las acciones de esa cuenta.

## Fuera de alcance
- Las operaciones abiertas del engine con su R y su resultado frente a la lista (spec posterior).
- Cambiar lo que hace el engine.
