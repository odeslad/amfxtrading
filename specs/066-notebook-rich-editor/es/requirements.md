# 066 — Editor enriquecido de la libreta

> Estado: **aprobada**
> Origen: [065-daily-notebook](../../../archive/2026-11/065-daily-notebook/es/requirements.md)

## Contexto
La libreta diaria (spec 065) guarda cada nota como texto plano. Las notas con listas o apartados se leen mal, y el texto pegado de un PDF conserva sus cortes de línea y los "•". Esta spec convierte la nota en un editor enriquecido (Tiptap): el formato se ve mientras se escribe y la nota se sigue guardando como texto, en Markdown.

## Capas afectadas
- backend · frontend

## Historias de usuario
- Como trader, quiero dar formato a mis notas mientras escribo, para leerlas bien después.
- Como trader, quiero pegar texto de otros sitios y que se vea bien, para no arreglarlo a mano.

## Criterios de aceptación
- AC 1. CUANDO el usuario abre un día ENTONCES la nota se ve con su formato y se edita ahí mismo, sin modos separados de editar y ver.
- AC 2. CUANDO usa la barra ENTONCES puede aplicar título, negrita, cursiva, lista, lista numerada, casillas, cita, enlace, deshacer y rehacer, y los formatos activos salen resaltados.
- AC 3. CUANDO escribe atajos de Markdown (`# `, `- `, `1. `, `[ ] `, `> `, `**negrita**`) o Ctrl+B / Ctrl+I / Ctrl+Z ENTONCES se aplica el formato.
- AC 4. CUANDO marca una casilla ENTONCES la nota se guarda con ella marcada.
- AC 5. CUANDO la nota cambia ENTONCES se guarda sola como en la spec 065; abrir una nota sin editarla nunca la cambia ni la guarda.
- AC 6. CUANDO una nota se guarda y se vuelve a abrir ENTONCES tiene el mismo formato y texto.
- AC 7. CUANDO se abre una nota de texto plano existente ENTONCES está todo su texto y se conservan sus saltos de línea.
- AC 8. CUANDO pega texto con formato (Word, web) ENTONCES se conservan los formatos admitidos y el resto pasa a texto normal.
- AC 9. CUANDO pega texto plano con líneas que empiezan por "•" ENTONCES pasan a ser una lista, y una línea cortada en mitad de una frase se une.
- AC 10. CUANDO pega una imagen ENTONCES se sube a Screenshots, como en la spec 065.
- AC 11. CUANDO la semana muestra una nota ENTONCES la muestra entera y con su formato, en la columna de su día; CUANDO la muestra el mes ENTONCES muestra sus tres primeras líneas con negrita y colores. Sin símbolos de Markdown ni HTML ejecutado; el clic abre el día.
- AC 12. CUANDO sigue un enlace ENTONCES se abre en otra pestaña; solo se admiten enlaces http, https y mailto, y el HTML dentro de una nota nunca se ejecuta.
- AC 13. CUANDO se usa en móvil ENTONCES la barra se desliza de lado y sus botones miden al menos 44 px de alto.
- AC 14. El editor se descarga solo al abrir un día de la libreta.
- AC 15. CUANDO el texto a guardar supera 20 000 caracteres, símbolos de Markdown incluidos, ENTONCES no se guarda y se avisa al usuario.
- AC 16. CUANDO elige un color en la barra ENTONCES lo toma el texto seleccionado, o lo que escriba a continuación: verde, rojo, naranja, azul o dorado; la X lo quita y el color actual sale resaltado. Los enlaces conservan su color.
- AC 17. CUANDO un texto con color se guarda y se vuelve a abrir ENTONCES conserva su color; un texto escrito o pegado que parezca una marca de color se queda como texto, el calendario no muestra las marcas y se descartan los colores del texto pegado.

## Fuera de alcance
- Imágenes dentro del texto, tablas, colores fuera de la paleta, colores de fondo, fuentes y bloques de código.
- Texto enriquecido en otras partes de la app.
- Editar en Markdown a la vista.
- Reescribir las notas ya guardadas.
