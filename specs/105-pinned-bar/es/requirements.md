# 105 — Cuentas y posiciones fijadas en el header

> Estado: **borrador**

## Contexto
La spec 090 permite fijar posiciones abiertas desde Journal › Positions; las fijadas salen al pie del sidebar de escritorio (símbolo, P&L, broker) y enlazan al gráfico. Las cuentas no se pueden fijar, y en móvil la lista de fijadas no se ve porque el sidebar lo sustituye la navegación inferior. El usuario quiere tener a la vista el profit flotante de las cuentas que elija mientras trabaja en cualquier parte de la app.

## Capas afectadas
- frontend

## Historias de usuario
- Como trader, quiero fijar una cuenta desde Journal › Accounts para tener su profit flotante a la vista en todas las pantallas de escritorio.
- Como trader, quiero las cuentas y las posiciones fijadas juntas en el header en escritorio, para verlas en todas las pantallas sin abrir el menú lateral.

## Criterios de aceptación
- CA 1. CUANDO el usuario pulsa el botón de pin de una cuenta en Journal › Accounts (tabla de escritorio) ENTONCES la cuenta queda fijada; pulsarlo otra vez la suelta. Los fijados se guardan por dispositivo al recargar, como los de posiciones.
- CA 2. CUANDO hay al menos una cuenta o posición fijada ENTONCES, en escritorio, los fijados salen en el header justo después de AMFX, en todas las pantallas; CUANDO no hay nada fijado ENTONCES el header queda como hoy. El header mantiene su altura.
- CA 3. CUANDO una cuenta está fijada ENTONCES el header muestra el nombre del broker y su profit flotante (el `profit` de la cuenta, suma de sus posiciones abiertas), en verde si es ≥ 0 y en rojo si es < 0, en la divisa de la cuenta, actualizado en vivo con los mensajes de cuenta.
- CA 4. CUANDO una posición está fijada ENTONCES sale en el header con los mismos datos que hoy (símbolo con el color del lado, P&L, broker) y sigue enlazando al gráfico de su broker y símbolo; el sidebar deja de mostrar la lista de fijadas.
- CA 5. CUANDO se pulsa una cuenta fijada ENTONCES la app abre Journal › Positions filtrado por ese broker (lo mismo que el doble clic en la fila de la cuenta).
- CA 6. CUANDO los elementos no caben en el ancho del header ENTONCES se deslizan en horizontal, sin saltar a una segunda línea ni empujar fuera el menú de usuario.
- CA 7. Primero las cuentas y después las posiciones, cada grupo en el orden en que se fijó. Los fijados de posiciones mantienen la limpieza de la spec 090 (una posición cerrada sale del header); una cuenta fijada se queda hasta que el usuario la suelta, y una cuenta sin datos en vivo muestra `—`.

## Fuera de alcance
- Móvil: el header y las pantallas quedan como hoy (sin fijados en móvil).
- Otros datos de la cuenta en el header (equity, balance, P&L del día).
- Reordenar los fijados arrastrando, o fijar desde el propio header.
- Sincronizar los fijados entre dispositivos (backend).
