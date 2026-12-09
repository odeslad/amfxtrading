# 096 — Un toque de zona solo cuenta con M5 en contra

> Estado: **borrador**

## Contexto
Hoy la watchlist (spec 073) arma un par para su siguiente señal cuando cualquier vela M5 toca la zona entre las EMA 24 y 48 de H1. También cuenta un toque con las EMAs de M5 ya a favor de la tendencia. Ese toque suele ser del movimiento anterior, y arma una señal horas después. El 09-12-2026 un pico de 70 pips en NZDCAD a las 02:00 tocó la zona con las EMAs de M5 a favor. Armó una compra a las 05:30 que acabó en stop. La entrada en la watchlist ya exige M5 en contra; el rearme tras una señal, no. El motor opera las mismas señales.

## Capas afectadas
- backend

## Historias de usuario
- Como operador, quiero que un toque de la zona solo cuente mientras las EMAs de M5 van en contra de la tendencia de H1, para que un toque del movimiento anterior no arme una señal nueva.

## Criterios de aceptación
- CA 1. CUANDO una vela M5 toca la zona de H1 y, al cierre de esa vela, la EMA 12 de M5 está del lado de la tendencia respecto a la 24 ENTONCES el toque no arma el par.
- CA 2. CUANDO una vela M5 toca la zona de H1 y, al cierre de esa vela, la EMA 12 de M5 está en contra de la tendencia ENTONCES el toque arma el par, como hoy.
- CA 3. CUANDO un par entra en la watchlist ENTONCES se aplica la misma regla (la entrada ya exige M5 en contra; su comprobación usa la misma vela).
- CA 4. CUANDO cambia la regla ENTONCES la watchlist en vivo, el detalle de señales, los días que se guarden desde entonces y el motor la usan.
- CA 5. CUANDO se reproduce NZDCAD en Darwinex del 09-12-2026 ENTONCES la señal de las 05:30 ya no aparece.

## Fuera de alcance
- Recalcular los días ya guardados. Va en la spec de EMAs configurables (ahora 097), que recalcula la watchlist; hasta entonces, los días pasados y las stats siguen con la regla antigua.
- Caducar un toque tras N velas.
