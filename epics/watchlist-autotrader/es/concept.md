# Autotrader de la watchlist — concepto

> Documento de concepto, no una spec técnica. Acordado con el usuario el 2026-12-06. Se parte en specs con `/amfx-spec-new`.

## Contexto
La watchlist (specs 073–076) calcula, en vivo y por par, las señales de la estrategia y el resultado de cada una en R (Day R). Hoy el trader abre esas operaciones a mano. Esta épica las automatiza: un engine que hace en una cuenta real exactamente lo que cuenta la lista, de modo que el resultado del día de la cuenta y el Day R de la lista coincidan salvo spread y deslizamiento. No tiene que ver con el diseño antiguo de `epics/trading-engine/` (un engine genérico de estrategias, nunca construido).

## Visión
- **Igual que la watchlist**: el engine opera cada señal que cuenta la lista, con las mismas reglas; no se inventa nada encima.
- **Una cuenta para empezar**: DEMO, con las señales de DEMO.
- **Riesgo**: 1R = 0,5% del balance al entrar; más adelante 1%.
- **Ahorro del spread (opcional)**: entrar al precio de la señal en vez de pagar el spread.
- **Una pantalla de estado** muestra qué hace el engine y por qué.

## Cómo funciona
1. Aparece una señal en la lista para un par de la cuenta (tras la hora From de la configuración elegida).
2. **Entrada** al precio de la señal:
   - Compra: si ASK ≤ precio de la señal → a mercado; si no, buy limit al precio de la señal.
   - Venta: si BID ≥ precio de la señal → a mercado; si no, sell limit al precio de la señal.
   - Con el "ahorro del spread" apagado, siempre a mercado.
   - Una límite sin llenar se cancela cuando llega la siguiente señal del par o el precio toca antes el stop.
3. **Stop** = el stop de la señal (1R). Lotes con el 0,5% del balance sobre la distancia al stop (el cálculo `risk_pct` que ya existe).
4. **Salida**, como valora la lista cada señal:
   - el stop (-1R);
   - el Target, si la configuración lo tiene (se cierra en T);
   - la siguiente señal del mismo par: cierra la operación abierta y abre la nueva;
   - las 23:00 de Madrid (cambio de día): cierra todo lo abierto y cancela las límites pendientes.
5. Cada orden va por el camino de comandos actual (`POST /commands` → `command.json` → EA) con el número mágico del engine.

## Detalles
| Tema | Decisión |
|---|---|
| Configuración | Una configuración guardada de Stats (broker, From, Target) elegida en la pantalla del engine |
| Cuenta | DEMO, con sus propias señales |
| Tamaño | 0,5% del balance por 1R (después 1%) |
| Encendido/apagado | Un interruptor en la pantalla. Apagado = no abre nada nuevo; lo abierto conserva su stop y sigue cerrándose por las reglas de salida |
| Cambio manual | Una operación cerrada o modificada a mano sale del control del engine; el engine sigue con la siguiente señal |
| Reinicio | El engine reconstruye su estado con las posiciones y órdenes abiertas con su número mágico y las señales guardadas |
| Pantalla de estado | Encendido/apagado · configuración en uso · operaciones abiertas y límites pendientes (señal, R, motivo) · registro de hoy (abrió, cerró, por qué, errores del EA) · R del día de la cuenta frente al Day R de la lista |

## Alcance por fases
- **v1**: DEMO, 0,5%, mercado + límites de ahorro de spread, todas las reglas de salida, encendido/apagado, pantalla de estado.
- **Después**: riesgo 1%, más cuentas (mirror preset), avisos de errores del engine.

## Specs candidatas
1. **Núcleo del engine [backend]** — seguir las señales de la lista para la cuenta; entrada (mercado/límite), tamaño, stop, salidas (siguiente señal, Target, 23:00), cancelación de límites, número mágico, estado guardado y reconstruido al reiniciar, interruptor; solo DEMO.
2. **Registro y API de estado del engine [backend + db]** — tabla de acciones del engine (abrió, cerró, canceló, error, motivo), `GET` de estado y registro, endpoints de encendido y configuración, mensaje WS en cada cambio.
3. **Pantalla de estado del engine [frontend]** — la pantalla descrita (maqueta primero).
4. **Riesgo al 1% y más cuentas** — más adelante.

## Preguntas abiertas
- Si el EA necesita algún cambio (los comandos actuales cubren mercado, límite, cierre y modificación; se comprueba en el diseño de la spec 1).
- Qué hacer si el EA rechaza una orden (reintentar o saltar la señal).
