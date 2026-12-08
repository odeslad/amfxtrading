# 088 — Sincronización de velas plegable

> Estado: **borrador**

## Contexto
Settings › Data (spec 049) muestra un bloque abierto por broker con una tabla de cinco filas cada uno. Con seis brokers hay que hacer mucho scroll para encontrar el que se quiere sincronizar.

## Capas afectadas
- frontend

## Historias de usuario
- Como operador, quiero cada bloque de broker plegado en una línea de resumen y abrir solo el que necesito, para ver todos los brokers de un vistazo.

## Criterios de aceptación
- CA 1. CUANDO se abre Settings › Data ENTONCES todos los bloques de broker están plegados salvo los que se dejaron abiertos en este dispositivo.
- CA 2. CUANDO un bloque está plegado ENTONCES su cabecera muestra el punto, el broker, su estado y un resumen: velas por temporalidad (`M5 2 047 · … · D1 1 681`) y la última sincronización; mientras sincroniza, la barra de progreso.
- CA 3. CUANDO el usuario pulsa la cabecera (o la flecha) ENTONCES el bloque se abre con la tabla de hoy y Sync selected; al pulsar otra vez se cierra.
- CA 4. CUANDO se recarga la página ENTONCES los bloques abiertos siguen abiertos en ese dispositivo.
- CA 5. CUANDO el usuario pulsa Expand all / Collapse all ENTONCES se abren / cierran todos los bloques.
- CA 6. Un broker con el EA desconectado no tiene flecha y no se puede abrir.
- CA 7. En móvil el resumen pasa a una segunda línea.

## Fuera de alcance
- Cambiar la sincronización, la tabla o los objetivos.
