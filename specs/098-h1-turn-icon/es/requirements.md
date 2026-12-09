# 098 — Icono de giro de H1 en la fila de la watchlist

> Estado: **borrador**

## Contexto
Un par puede entrar en la watchlist en un sentido, dar señales y volver a entrar en el otro cuando se cruzan las EMAs de H1. La fila muestra entonces el lado actual (p. ej. BUY), mientras sus señales y su Day R siguen sumando las señales anteriores (p. ej. SELL). El 09-12-2026, AUDUSD en Darwinex mostraba BUY con 2 señales y +1,15R, y las dos señales eran ventas. El detalle de señales ya lo cuenta todo; a la fila solo le falta decir que la tendencia giró.

## Capas afectadas
- frontend

## Historias de usuario
- Como operador, quiero una marca en la fila cuando la tendencia de H1 giró durante el día, para saber que tengo que abrir el detalle antes de leer sus señales y su Day R.

## Criterios de aceptación
- CA 1. CUANDO alguna señal del día de la fila va al revés que su lado ENTONCES se ve un icono de giro junto al lado, en la tabla y en la tarjeta móvil.
- CA 2. CUANDO el usuario pasa el ratón o enfoca el icono ENTONCES lee "H1 trend turned today: earlier signals were SELL" (o BUY).
- CA 3. CUANDO todas las señales del día van en el sentido de la fila, o no hay ninguna, ENTONCES no se ve el icono.

## Fuera de alcance
- Un giro sin ninguna señal antes (la fila no sabe el lado anterior).
- Cambiar cómo cuentan Signals y Day R.
