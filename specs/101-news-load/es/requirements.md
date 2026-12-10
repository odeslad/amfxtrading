# 101 — Medir el bloqueo con noticias

> Estado: **borrador**

## Contexto
Con noticias de impacto (2026-12-09 20:00 y 2026-12-10 14:30, hora de Madrid), la app se congela mientras MT4 sigue funcionando: las cuentas se ponen en gris, los gráficos pierden el precio y la página deja de responder.

Lo que sabemos:
- **Una cuenta gris significa que no llegan datos en vivo del EA.** Una tarjeta se pone gris cuando sus últimos datos de cuenta llegaron por `account.json`, el fichero que el EA escribe cada minuto, en vez de por el pipe, que los trae cada segundo. Así que durante el bloqueo lo más probable es que al backend no le llegaran los mensajes del pipe del EA. La razón puede ser que el EA de estado se atascara, o que el backend no leyera el pipe a tiempo.
- **Darwinex mostró lo mismo el 2026-12-09.** Su pipe seguía "conectado" mientras su EA no enviaba nada durante unos minutos, y MT4 seguía operando.
- **El CPU del servidor** pasa de un 25 % a un 50 % con la noticia (8 núcleos). Los 11 terminales MT4 se llevan la mayor parte.
- **Lo que no queda registrado:**
  - cuántos mensajes envía cada EA por minuto y su silencio más largo;
  - el CPU y el retraso del propio backend;
  - los mensajes que el backend descarta a una página lenta. Las líneas de log de eso no llevan hora ni motivo.

Así que aún no podemos saber si se atasca el EA, el backend o la página. Esta spec solo **mide**, para que la próxima noticia lo muestre. El arreglo viene en una spec posterior, con los datos.

## Capas afectadas
- db · backend

## Historias de usuario
- Como operador, quiero un registro minuto a minuto del pipe de cada EA, del backend y de la conexión con mi página, para que el próximo bloqueo muestre cuál se atascó.

## Criterios de aceptación
- AC 1. CUANDO acaba un minuto ENTONCES el backend guarda por cada broker cuántos mensajes del pipe llegaron (ticks, posiciones, cuenta) y el hueco más largo entre dos de ellos, en segundos.
- AC 2. CUANDO acaba un minuto ENTONCES el backend guarda su propio CPU (% de un núcleo) y el retraso de su event loop (medio y máximo, ms).
- AC 3. CUANDO acaba un minuto ENTONCES el backend guarda cuántos mensajes descartó a las páginas y cuántas conexiones cortó.
- AC 4. CUANDO el backend descarta mensajes a una página o le corta la conexión ENTONCES escribe una línea con la hora, el usuario y cuánto había pendiente, como mucho una vez por página y minuto; las líneas de conexión y desconexión llevan la hora.
- AC 5. CUANDO se mide ENTONCES nada más cambia: los mismos mensajes llegan a las páginas, y el coste se queda por debajo del 1 % de un núcleo.
- AC 6. CUANDO llegue la próxima noticia ENTONCES, con los minutos guardados, Claude informa de qué parte se atascó: el pipe de un EA se quedó en silencio, el backend estaba ocupado o la página se quedó atrás.

## Fuera de alcance
- Cualquier arreglo (una spec posterior, cuando estén los datos).
- Mostrar estas cifras en la app: Claude las lee de la base de datos. Pueden ir a Settings › Server más adelante si es útil.
