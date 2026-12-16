# 110 — Sesiones guardadas de Backtest

> Status: **closed**
> Épica: [manual-backtesting](../../../epics/manual-backtesting/es/concept.md), spec candidata 3
> Sigue a: [109-backtest-positions](../../../archive/2026-12/109-backtest-positions/es/requirements.md)

## Contexto
Las specs 108 y 109 entregaron la sección Backtest: la reproducción, las posiciones y órdenes ficticias, la libreta y los dibujos. Todo vive en la memoria de la página, así que recargar, cerrar el navegador o cargar otro par pierde el trabajo. Esta spec permite al operador conservar una sesión y continuarla más tarde, en cualquier dispositivo.

## Capas afectadas
- db
- backend
- frontend

## Historias de usuario
- Como operador, quiero guardar la sesión en la que estoy trabajando, para que una recarga o el final del día no la pierdan.
- Como operador, quiero una lista de mis sesiones guardadas con su resultado, para encontrar una y ver cómo fue.
- Como operador, quiero reabrir una sesión y continuar exactamente donde se quedó, para practicar un tramo largo durante varios días.
- Como operador, quiero renombrar y borrar sesiones, para mantener la lista ordenada.

## Criterios de aceptación

### Guardar
- AC 1. CUANDO hay una fecha cargada ENTONCES la libreta ofrece Save. Guardar pide un nombre, propuesto a partir del par y la fecha del instante, y conserva la sesión para el usuario.
- AC 2. Una sesión guardada conserva: broker, par, instante, paso, las temporalidades de los gráficos y si el segundo gráfico está abierto, el spread, las posiciones abiertas, las órdenes pendientes, las operaciones cerradas, una pregunta pendiente de respuesta y los dibujos de la sesión.
- AC 3. CUANDO hay una sesión guardada abierta y cambia algo del AC 2 ENTONCES se vuelve a guardar sola, sin preguntar. La libreta indica si todo está guardado, se está guardando o no se pudo guardar.
- AC 4. CUANDO un guardado falla ENTONCES la sección lo dice y lo reintenta con el siguiente cambio; el trabajo de la página no se pierde.
- AC 5. Una sesión que nunca se guardó se comporta como hoy: salir o recargar la pierde.

### Lista
- AC 6. La sección tiene una lista de las sesiones guardadas del usuario, la de cambio más reciente primero: nombre, broker, par, el instante en el que está, número de operaciones cerradas, total en R y cuándo se guardó por última vez.
- AC 7. Una sesión se puede renombrar y borrar desde la lista; borrar pide confirmación. Dos sesiones del usuario no pueden tener el mismo nombre.
- AC 8. CUANDO el usuario no tiene sesiones guardadas ENTONCES la lista lo dice y explica cómo guardar una.

### Reabrir
- AC 9. CUANDO el operador abre una sesión de la lista ENTONCES la sección la muestra como se guardó: broker, par, gráficos, instante, posiciones y órdenes en los gráficos, la libreta y los dibujos.
- AC 10. CUANDO se reabre una sesión ENTONCES retroceder deshace como si la página nunca se hubiera cerrado (spec 109, AC 15).
- AC 11. CUANDO hay trabajo sin guardar con posiciones abiertas, órdenes pendientes u operaciones cerradas y el operador abre otra sesión ENTONCES la sección pregunta antes.
- AC 12. CUANDO el broker o el par de una sesión guardada ya no está disponible para el usuario ENTONCES la sesión sigue en la lista, no se puede abrir y dice por qué.
- AC 13. El nombre de la sesión abierta se ve en la sección. Las sesiones son por usuario: la misma lista en todos los dispositivos.

### Sesión nueva y cambios de fecha
- AC 14. La sección ofrece New session: deja la sesión guardada como está y empieza una vacía sin guardar.
- AC 15. CUANDO hay una sesión guardada abierta y el operador carga otra fecha, pulsa Random o cambia de broker o de par ENTONCES la sesión guardada lo sigue: conserva sus operaciones cerradas y pasa al nuevo sitio, como hace hoy la libreta (spec 109, AC 19).
- AC 16. Reset en una sesión guardada la vacía y la guarda vacía; la sesión sigue en la lista.

## Fuera de alcance
- Estadísticas entre sesiones.
- Compartir una sesión con otro usuario.
- Exportar una sesión.
- Varios pares en una sesión.
- Texto o capturas por operación.
- Móvil.
