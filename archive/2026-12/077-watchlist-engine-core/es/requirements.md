# 077 — Engine de la watchlist: núcleo

> Estado: **cerrada**
> Épica: [watchlist-autotrader](../../../../epics/watchlist-autotrader/es/concept.md) (spec candidata 1)

## Contexto
La watchlist calcula cada señal de la estrategia y su resultado en R. El trader abre esas operaciones a mano. Esta spec añade el engine que las abre en las cuentas elegidas (DEMO para empezar) con las mismas reglas, para que la cuenta siga lo que cuenta la lista. El engine se enciende y se configura desde el frontend; la pantalla de estado completa (operaciones abiertas, registro de acciones, R de la cuenta frente a la lista) llega en las siguientes specs, y hasta entonces el engine escribe sus acciones en el log del backend.

## Capas afectadas
- backend (el engine, la API de su configuración)
- frontend (la icono de engranaje y el filtro Source en el diario y las tablas en vivo; una sección Engine nueva en el menú principal, con una pestaña Settings: el interruptor y la configuración)
- db (configuración del engine y sus operaciones abiertas, para sobrevivir a un reinicio)
- ea solo si el diseño encuentra un comando que falte

## Historias de usuario
- Como trader, quiero encender y apagar el engine y elegir su configuración desde la app, para controlarlo sin tocar el servidor.
- Como trader, quiero que el engine opere por mí cada señal de la watchlist de las cuentas elegidas, con la entrada, el stop y las salidas de la lista, para que la cuenta coincida con la lista sin que yo intervenga.

## Criterios de aceptación
- CA 0. CUANDO abro Engine › Settings (sección propia del menú principal, `/engine`) ENTONCES veo el interruptor y su configuración: su propia hora From y su Target (las mismas opciones que la lista), las cuentas (selección múltiple de los brokers, DEMO por defecto; cada una opera sus propias señales), el riesgo (0,5%) y el ahorro del spread sí/no; los cambios se guardan al momento y el engine los aplica desde la siguiente señal.
- CA 1. CUANDO el engine está encendido Y una señal nueva de un par de una cuenta elegida cruza a la hora From del engine o después ENTONCES el engine abre una operación.
- CA 2. CUANDO el ahorro del spread está activo Y el precio ya está en el de la señal (ASK ≤ precio en compra, BID ≥ precio en venta) ENTONCES entra a mercado; si no, pone una orden límite al precio de la señal. CUANDO el ahorro está apagado ENTONCES entra siempre a mercado.
- CA 3. CUANDO una límite no se llena Y llega la siguiente señal del par o el precio toca el stop ENTONCES la límite se cancela.
- CA 4. CUANDO se abre una operación ENTONCES su stop es el de la señal y sus lotes arriesgan el 0,5% del balance de esa cuenta sobre la distancia al stop.
- CA 5. CUANDO el engine tiene Target Y la operación lo alcanza ENTONCES se cierra en T.
- CA 6. CUANDO llega una señal nueva del mismo par ENTONCES se cierra la operación abierta del par y se abre la nueva.
- CA 7. CUANDO son las 22:45 de Madrid (cierra la sesión del broker y se abre el spread) ENTONCES se cierra toda operación abierta y se cancela toda límite pendiente; el cambio de día (23:00) lo hace también si queda algo.
- CA 7b. CUANDO una señal cruza entre las 22:45 y las 02:00 de Madrid ENTONCES no se abre operación; Engine › Settings muestra esta regla en una etiqueta.
- CA 7c. CUANDO el spread en la señal supera el doble del spread medio del par en los últimos 10 minutos ENTONCES no se abre operación (queda en el log).
- CA 8. CUANDO el engine está apagado ENTONCES no abre nada nuevo; lo ya abierto conserva su stop y se sigue cerrando por los CA 5–7.
- CA 9. CUANDO una operación del engine se cierra o modifica a mano ENTONCES el engine deja de gestionarla y sigue con la siguiente señal.
- CA 10. CUANDO el backend se reinicia ENTONCES el engine reconstruye sus operaciones abiertas y límites pendientes desde la cuenta (por su número mágico) y sigue gestionándolas.
- CA 11. CUANDO el EA rechaza una orden ENTONCES el engine lo registra y salta esa señal (sin reintentar).
- CA 12. CUANDO el engine actúa (abre, pone, cancela, cierra, salta) ENTONCES escribe una línea en el log del backend con el par, la señal y el motivo.
- CA 13. CUANDO una operación, posición u orden la abrió el engine (su número mágico) ENTONCES un icono azul de engranaje aparece junto a su par en el diario y en las tablas en vivo de Positions y Orders, y un filtro Source (All / Manual / Engine) muestra solo un tipo.

## Fuera de alcance
- La pantalla de estado completa: operaciones abiertas, tabla de registro de acciones, R de la cuenta frente a la lista (specs 2 y 3 de la épica).
- Riesgo distinto del 0,5%.
