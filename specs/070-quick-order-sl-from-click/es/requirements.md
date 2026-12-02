# 070 — Órdenes rápidas: stop loss desde el clic del gráfico

> Estado: **borrador**

## Contexto
Las órdenes rápidas (spec 054) se abren desde el menú contextual del gráfico con una configuración guardada: tamaño, stop loss en pips, take profit y un mirror preset opcional. Cuando el tamaño depende del riesgo (Risk % de la propia configuración o un broker del preset en Risk %), los lotes salen de la distancia al stop loss, así que hoy el stop loss es un número fijo de pips puesto en Settings. El operador quiere poner ese stop loss donde hace clic en el gráfico.

## Capas afectadas
- backend (la configuración guardada ya no exige stop loss en pips con Risk %)
- frontend

## Historias de usuario
- Como operador, quiero que el precio donde hago clic derecho sea el stop loss de una orden rápida por riesgo, para medir el riesgo desde el nivel que elegí en el gráfico.
- Como operador, quiero que el menú ofrezca solo el lado que encaja con ese stop loss, para no enviar una orden que el broker rechazaría.

## Criterios de aceptación
- AC 1. Una orden rápida está en **modo SL del clic** CUANDO su configuración va por Risk % O su mirror preset tiene al menos un broker activo en Risk %.
- AC 2. CUANDO está en modo SL del clic ENTONCES el menú contextual ofrece solo la orden rápida a mercado, con el precio del clic como stop loss para todos los brokers de la orden (también los de lotes fijos); no se ofrecen las órdenes pendientes rápidas (Quick buy/sell at).
- AC 3. CUANDO el precio del clic está por debajo del bid ENTONCES solo se ofrece Quick buy; CUANDO está por encima del ask, solo Quick sell; CUANDO cae dentro del spread, ninguna orden rápida.
- AC 4. La opción del menú muestra el stop loss y su distancia en pips (p. ej. `Quick buy · SL 1.08420 · 18.5 pips`).
- AC 5. El take profit mantiene el modo configurado: un ratio (R) se mide desde el stop loss del clic; pips, desde la entrada; ninguno = sin take profit.
- AC 6. La confirmación muestra la entrada, el stop loss del clic, el take profit y los lotes por broker antes de enviar, como hoy; el backend calcula los lotes por riesgo con las mismas reglas que New Trade.
- AC 7. En Settings › Trading › Quick orders, CUANDO la configuración está en modo SL del clic ENTONCES el campo de stop loss en pips queda deshabilitado, conserva su valor guardado y muestra la nota "SL from the chart click (Risk %)"; al guardar ya no se exige en ese modo.
- AC 8. CUANDO no está en modo SL del clic ENTONCES las órdenes rápidas funcionan como hoy (mercado y pendientes, stop loss en pips).

## Fuera de alcance
- Cambiar New Trade o las reglas de cálculo por riesgo del backend.
- Stop loss desde el clic en configuraciones de lotes fijos.
