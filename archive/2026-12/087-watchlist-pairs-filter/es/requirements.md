# 087 — Filtro de pares de la watchlist

> Estado: **cerrada**
> Sigue a: [086 — Pares del engine por cuenta](../../../../archive/2026-12/086-engine-pairs-per-account/es/requirements.md)

## Contexto
El engine ya puede saltarse los pares apagados de una cuenta (spec 086). La watchlist sigue listando todos los pares activos de todos los brokers y su Total R los cuenta todos, así que el usuario no ve el día como lo operaría el engine. Los filtros de la watchlist (Day, From, Target, Broker) se guardan en el dispositivo.

## Capas afectadas
- frontend

## Historias de usuario
- Como trader, quiero apagar pares en la watchlist, por broker, para que la lista y su Total R muestren solo los pares que me interesan.

## Criterios de aceptación
- CA 1. CUANDO el usuario abre la watchlist ENTONCES hay un filtro **Pairs** en la barra de filtros junto a Broker que indica cuántos pares están encendidos (p. ej. "12/28"); con todos encendidos indica "All".
- CA 2. CUANDO el usuario abre el filtro ENTONCES un panel muestra, por cada broker de la lista (solo el elegido si Broker no es All), sus pares activos como fichas con All / None, como en Engine › Settings.
- CA 3. CUANDO se apaga un par ENTONCES su fila sale de la lista y deja de contar en el Total R al momento.
- CA 4. CUANDO se recarga la página ENTONCES la elección se conserva en ese dispositivo, por broker.
- CA 5. CUANDO todos los pares de los brokers mostrados están apagados ENTONCES la lista muestra su estado vacío.
- CA 6. En móvil el panel se abre a todo el ancho y las fichas pasan de línea.
- CA 7. CUANDO el usuario abre Watchlist › Stats ENTONCES el mismo filtro Pairs está junto a Broker, comparte la misma elección y los pares apagados salen de los gráficos y del resumen.

## Fuera de alcance
- Enlazar con los pares del engine (spec 086); guardar la elección en el servidor; el detalle de la señal.
