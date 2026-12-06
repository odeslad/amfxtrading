# 078 — Sección Desk

> Estado: **borrador**

## Contexto
El menú principal tiene siete entradas: Journal, Notebook, Chart, Stats, Watchlist, Engine (spec 077) y Settings. Notebook, Stats, Watchlist y Engine son las herramientas de estudio y automatización del trader, y juntas saturan el menú. Esta spec las agrupa en una sección nueva, **Desk**, hecha como Settings: a la izquierda una lista de sus apartados y a la derecha el elegido; en el móvil, primero la lista y luego el apartado.

## Capas afectadas
- frontend

## Historias de usuario
- Como trader, quiero un menú principal corto (Journal, Chart, Desk, Settings), para encontrar al momento las pantallas del día.
- Como trader, quiero Watchlist, Stats, Engine y Notebook dentro de Desk, listados como los apartados de Settings, para tener juntas las herramientas de estudio.
- Como trader, quiero que mis enlaces y marcadores antiguos sigan funcionando, para que nada se rompa.

## Criterios de aceptación
- CA 1. CUANDO abro la app ENTONCES el menú principal muestra, en este orden, Journal, Chart, Desk y Settings, y nada más.
- CA 2. CUANDO abro Desk en el ordenador ENTONCES veo una lista lateral (Watchlist, Stats, Engine, Notebook) al estilo de Settings, con el apartado elegido a su derecha; si no hay ninguno elegido, se abre Watchlist.
- CA 3. CUANDO elijo un apartado ENTONCES la dirección es `/desk/<apartado>` (`/desk/watchlist`, `/desk/stats`, `/desk/engine`, `/desk/notebook`), el botón atrás vuelve al apartado anterior y al recargar se mantiene.
- CA 4. CUANDO abro Desk en el móvil ENTONCES veo primero la lista; al elegir un apartado se muestra con una forma de volver a la lista, como en Settings.
- CA 5. CUANDO un apartado tiene sus propias pestañas u opciones en la dirección (pestañas de Watchlist y Stats, `?tab=`, un día de Notebook) ENTONCES funcionan como hoy dentro de Desk.
- CA 6. CUANDO abro una dirección antigua (`/watchlist`, `/stats`, `/engine`, `/notebook`, `/schemas`, con o sin opciones) ENTONCES llego al mismo sitio dentro de Desk, con sus opciones.
- CA 7. CUANDO cualquier pantalla enlaza a uno de estos apartados (alertas, gráfico, diario) ENTONCES el enlace lleva a su sitio dentro de Desk.

## Fuera de alcance
- Cambiar lo que muestran o hacen Watchlist, Stats, Engine o Notebook.
- Journal, Chart y Settings, salvo el menú.
- La pestaña Status del engine (siguiente spec del engine).
