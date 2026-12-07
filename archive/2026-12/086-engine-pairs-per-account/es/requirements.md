# 086 — Pares del engine por cuenta

> Estado: **cerrada**
> Sigue a: [082 — Ajustes del engine por cuenta](../../../../specs/082-engine-account-settings/es/requirements.md)

## Contexto
Cada cuenta del engine (spec 082) opera las señales de todos los pares que envía su broker. El operador quiere elegir, por cuenta, qué pares opera el engine.

## Capas afectadas
- db · backend · frontend

## Historias de usuario
- Como operador, quiero encender o apagar pares para el engine en cada cuenta, para que solo opere ahí los pares que elijo.

## Criterios de aceptación
- AC 1. CUANDO el operador abre una cuenta en Engine › Settings ENTONCES una fila **Pairs** muestra una ficha por cada par que envía el broker (sus pares activos), naranja si está encendido y gris si está apagado, con "N of M on".
- AC 2. CUANDO el operador pulsa una ficha, o "All" / "None" ENTONCES los pares cambian y se guardan al momento; si falla el guardado, se deshace con un aviso.
- AC 3. CUANDO llega una señal de un par apagado ENTONCES el engine no la opera y el log registra un salto "Pair off".
- AC 4. CUANDO se apaga un par mientras el engine tiene una entrada en él ENTONCES esa entrada se sigue gestionando como antes (se cierra en la siguiente señal o a las 22:45).
- AC 5. Todos los pares empiezan encendidos; un par que se active más tarde en Settings › Visibility empieza encendido.
- AC 6. La lista de cuentas muestra una columna **Pairs** "encendidos / total".
- AC 7. La línea de ajustes del log de la cuenta lista los pares apagados ("Pairs off: EURGBP, GBPCAD" o "All pairs").

## Fuera de alcance
- Ajustes distintos (riesgo, target…) por par.
