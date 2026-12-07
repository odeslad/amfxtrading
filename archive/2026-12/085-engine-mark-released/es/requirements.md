# 085 — Marca del engine: gestionada o soltada

> Estado: **cerrada**
> Sigue a: [077 — Engine](../../../../specs/077-watchlist-engine-core/es/requirements.md)

## Contexto
El engranaje junto a una posición u orden indica que lleva el número mágico del engine. Cuando el operador cambia a mano su SL o TP, el engine la suelta ("Changed by hand, left alone") y deja de cerrarla en la siguiente señal o a las 22:45, pero el engranaje se ve igual, así que el operador no sabe si el engine la sigue gestionando.

## Capas afectadas
- backend · frontend

## Historias de usuario
- Como operador, quiero ver de un vistazo si el engine sigue gestionando una posición u orden, para saber cuáles quedan en mis manos.

## Criterios de aceptación
- AC 1. CUANDO una posición abierta u orden pendiente lleva el mágico del engine y el engine la gestiona ENTONCES su engranaje sale en azul con el texto "Managed by the engine".
- AC 2. CUANDO el engine la ha soltado (cambiada a mano, o cualquier entrada que el engine ya no sigue) ENTONCES su engranaje sale en gris con el texto "Opened by the engine · left to you".
- AC 3. CUANDO el operador cambia el SL o TP de una posición gestionada ENTONCES su engranaje pasa a gris en un par de segundos, sin recargar.
- AC 4. Igual en Journal › Positions y Orders, en tablas de escritorio y tarjetas de móvil.
- AC 5. Las operaciones cerradas mantienen el engranaje azul como hoy.

## Fuera de alcance
- Cambiar lo que hace el engine con una posición cambiada a mano.
- Detectar una orden pendiente movida solo de precio (hoy el engine no lo detecta).
