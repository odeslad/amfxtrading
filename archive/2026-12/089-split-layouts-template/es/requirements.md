# 089 — Los split layouts muestran la plantilla de medias

> Estado: **cerrada**
> Sigue a: [063 — Split layouts](../../../../archive/2026-11/063-split-layouts/es/requirements.md) y spec 052 (plantillas de medias)

## Contexto
Un split layout guarda broker, par y temporalidad por lado; las medias que dibuja cada gráfico salen de la regla de plantillas de la spec 052 (broker + temporalidad → broker → por defecto). El layout nunca muestra qué plantilla es, así que el usuario no ve con qué estrategia se abrirá cada lado.

## Capas afectadas
- frontend

## Historias de usuario
- Como trader, quiero que cada lado de un split layout muestre la plantilla de medias que dibujará, para saber la estrategia antes de aplicarlo.

## Criterios de aceptación
- CA 1. CUANDO Settings › Display › Split layouts muestra un layout ENTONCES cada lado muestra, de solo lectura, la plantilla que dibujará su gráfico y de dónde viene (`broker · TF`, `broker`, `default`).
- CA 2. CUANDO el panel de split layouts del gráfico lista los layouts ENTONCES cada lado muestra el nombre de su plantilla.
- CA 3. CUANDO cambia una asignación (en Settings o en el panel de indicadores del gráfico) ENTONCES la plantilla mostrada se actualiza al momento.
- CA 4. En móvil la plantilla va dentro de la tarjeta de cada lado.

## Fuera de alcance
- Elegir una plantilla por layout; cambiar la regla de asignación.
