# 091 — Temporalidad semanal (W1)

> Estado: **borrador**

## Contexto
La app trabaja con M5, M15, H1, H4 y D1. El usuario quiere la temporalidad semanal en todo lo que hoy ofrece D1. La temporalidad se guarda como texto, así que la base de datos no necesita migración; el EA tiene que enviar y escribir W1, el backend aceptarlo y el frontend ofrecerlo.

## Capas afectadas
- ea · backend · frontend

## Historias de usuario
- Como trader, quiero un gráfico semanal con su vela en curso, su histórico y sus medias, para leer la tendencia mayor sin salir de la app.
- Como trader, quiero W1 en todos los sitios donde elijo temporalidad (sincronización, plantillas de medias, alertas de cruce, notificaciones, split layouts), para que funcione como cualquier otra.

## Criterios de aceptación
- CA 1. CUANDO el EA de estado envía un tick ENTONCES lleva la vela W1 en curso (`w1_time`, `w1_open`, `w1_high`, `w1_low`) y el EA escribe `candles_<SYM>_W1.json` como las demás temporalidades.
- CA 2. CUANDO el backend lee `candles_<SYM>_W1.json` ENTONCES guarda las velas W1 cerradas; CUANDO cambia `w1_time` en un tick ENTONCES guarda y emite la vela W1 que acaba de cerrar.
- CA 3. CUANDO se abre el selector de temporalidad del gráfico ENTONCES aparece W1 y muestra el histórico más la vela en curso.
- CA 4. CUANDO Settings › Data lista un broker ENTONCES W1 tiene su fila con velas, objetivo (1 000 por defecto), última sincronización y estado, y se sincroniza con el EA de órdenes.
- CA 5. W1 se puede elegir en plantillas de medias (Only on W1), alertas de cruce, notificaciones de medias y split layouts.
- CA 6. La vela semanal es la de MT4 (abre el domingo, hora del broker); la app no la reconstruye.
- CA 7. Hasta que se carguen los EAs nuevos la app sigue funcionando: W1 simplemente no tiene datos.

## Fuera de alcance
- Mensual (MN1) u otras temporalidades nuevas; reconstruir W1 a partir de D1.
