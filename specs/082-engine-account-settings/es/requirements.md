# 082 — Ajustes del engine por cuenta

> Estado: **borrador**
> Sigue a [077-watchlist-engine-core](../../077-watchlist-engine-core/es/requirements.md) y [080-engine-tunable-rules](../../080-engine-tunable-rules/es/requirements.md).

## Contexto
El engine tiene un único juego de ajustes para todas las cuentas elegidas: un on/off, un From, Target, riesgo, pausa y filtro de spread. El trader quiere que cada cuenta (DEMO, FTMO…) tenga los suyos, para llevarlas de forma distinta.

## Capas afectadas
- db · backend · frontend

## Historias de usuario
- Como trader, quiero que cada cuenta tenga sus ajustes del engine, para operar distinto una demo y una cuenta fondeada.
- Como trader, quiero un interruptor general, para parar el engine en todas a la vez.

## Criterios de aceptación
- AC 1. CUANDO abro Desk › Engine ENTONCES veo un "Engine on/off" general y una lista de las cuentas con un resumen de cada una; al elegir una se ven su on/off, From, Target, Risk per 1R, No new trades, Spread filter y Spread saving.
- AC 2. CUANDO el interruptor general está apagado ENTONCES ninguna cuenta abre operaciones nuevas, diga lo que diga la suya; las abiertas conservan su stop y sus reglas de salida.
- AC 3. CUANDO una cuenta está apagada ENTONCES no abre nada; las demás siguen.
- AC 4. CUANDO cambio un ajuste de una cuenta ENTONCES se guarda al momento, vale para esa cuenta desde su siguiente señal, y una línea `settings` del log nombra la cuenta y sus valores.
- AC 5. CUANDO esto se despliega ENTONCES los ajustes de hoy pasan a DEMO (encendida como hoy); el resto de cuentas empieza apagada con los valores por defecto.
- AC 6. CUANDO se añade una cuenta a los brokers del backend ENTONCES aparece en la lista, apagada, con los valores por defecto.
- AC 7. La regla fija (cierre a las 22:45) queda debajo, común a todas las cuentas.

## Fuera de alcance
- Stats del engine (spec 083).
- Ajustes por par.
