# 080 — Reglas ajustables del engine

> Estado: **borrador**
> Sigue a [077-watchlist-engine-core](../../077-watchlist-engine-core/es/requirements.md) y [079-engine-log](../../079-engine-log/es/requirements.md).

## Contexto
El engine arriesga un 0,5 % fijo por 1R, no abre operaciones nuevas de 22:45 a 02:00 (Madrid) y salta una señal cuando el spread supera 2× su media de 10 minutos. Las tres reglas están fijas en el código y se muestran en el cuadro "Session rules (fixed)". El trader quiere elegirlas en la pantalla del engine.

## Capas afectadas
- db · backend · frontend

## Historias de usuario
- Como trader, quiero elegir el riesgo por 1R, para subirlo cuando el engine demuestre que funciona.
- Como trader, quiero elegir las horas sin operaciones nuevas, para evitar las horas flojas o de spread ancho.
- Como trader, quiero elegir el filtro de spread (límite y ventana), o apagarlo, para ajustar lo estricto que es.

## Criterios de aceptación
- AC 1. CUANDO abro Desk › Engine ENTONCES "Risk per 1R" es una lista: 0,25, 0,5, 0,75, 1, 1,5, 2 % del balance (por defecto 0,5).
- AC 2. CUANDO abro Desk › Engine ENTONCES "No new trades" tiene dos listas, desde (20:00–22:45) y hasta (00:00–06:00), en tramos de 15 minutos (por defecto 22:45 → 02:00, Madrid).
- AC 3. CUANDO abro Desk › Engine ENTONCES "Spread filter" tiene dos listas: límite 1,5×, 2×, 3× u Off, y ventana de 5, 10, 15 o 30 min (por defecto 2×, 10 min). Con Off la ventana queda desactivada.
- AC 4. CUANDO cambio cualquiera ENTONCES se guarda al momento, vale desde la siguiente señal (las operaciones abiertas conservan sus lotes) y una línea `settings` del log muestra los valores nuevos.
- AC 5. CUANDO llega una señal dentro de las horas sin operaciones ENTONCES se salta con "Outside <hasta>–<desde>".
- AC 6. CUANDO el spread supera el límite elegido × su media en la ventana elegida ENTONCES la señal se salta; con Off ninguna señal se salta por spread.
- AC 7. CUANDO miro el cuadro "Session rules (fixed)" ENTONCES solo muestra la regla fija: todo se cierra y toda limit se cancela a las 22:45.

## Fuera de alcance
- Cambiar el cierre de las 22:45.
- Valores por cuenta (un único juego para todas, como hoy).
