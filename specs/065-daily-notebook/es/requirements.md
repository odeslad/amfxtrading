# 065 — Libreta diaria

> Estado: **aprobada**

## Contexto
El Diario muestra lo que hicieron las cuentas (Accounts, Positions, Orders, History), pero no hay un sitio donde apuntar lo que el trader pensó, vio o decidió un día concreto. Hoy esas notas viven fuera de la app, separadas de las operaciones de las que hablan. Esta spec añade una libreta como sección propia de la app (junto al Diario, no dentro): una nota por día, con texto libre, enlaces a operaciones y capturas de pantalla, y un calendario que muestra qué días tienen nota.

## Capas afectadas
- db · backend · frontend

## Historias de usuario
- Como trader, quiero escribir una nota para un día concreto, para llevar un diario de mi trading.
- Como trader, quiero enlazar operaciones a la nota de un día, para ver lo que escribí junto a las operaciones de las que habla.
- Como trader, quiero adjuntar capturas a una nota, para conservar el gráfico tal como lo vi.
- Como trader, quiero abrir la libreta en un calendario por mes, semana o día, para ver de un vistazo sobre qué días escribí y volver a ellos.

## Criterios de aceptación
- CA 1. CUANDO el usuario abre la sección Notebook desde el menú principal ENTONCES se muestra un calendario del mes actual y cada día con nota aparece marcado.
- CA 2. CUANDO el usuario cambia entre las vistas de mes, semana y día ENTONCES el calendario muestra ese rango; las flechas pasan al rango anterior / siguiente y "Hoy" vuelve al actual.
- CA 3. CUANDO el calendario muestra un día con nota ENTONCES muestra un avance (inicio del texto, número de operaciones enlazadas, número de capturas), y solo aparecen las notas del usuario: sin P&L, resultados ni colores de operaciones.
- CA 4. CUANDO el usuario abre un día ENTONCES puede escribir o editar la nota de ese día; hay como mucho una nota por día y usuario.
- CA 5. CUANDO el usuario edita el texto ENTONCES se guarda solo (sin botón Guardar) y el estado de guardado es visible.
- CA 6. CUANDO el usuario enlaza operaciones ENTONCES elige entre las operaciones cerradas o abiertas ese día (cualquier broker), puede buscar también en otros días, y cada operación enlazada muestra broker, símbolo, tipo, lotes y resultado; quitar un enlace no toca la operación.
- CA 7. CUANDO el usuario adjunta una captura (selector de archivos, arrastrar y soltar o pegar en escritorio; archivo o carrete en móvil) ENTONCES se sube al servidor y se muestra en miniatura; al pulsarla se abre a tamaño completo; se puede borrar.
- CA 8. CUANDO una captura no es una imagen (PNG, JPEG, WebP) o pesa más de 10 MB ENTONCES se rechaza con un mensaje claro.
- CA 9. CUANDO una nota se queda sin texto, sin operaciones y sin capturas ENTONCES se borra y el día deja de estar marcado.
- CA 10. CUANDO se borra una nota ENTONCES sus archivos de captura se borran del disco del servidor.
- CA 11. CUANDO el usuario está en móvil ENTONCES el calendario y la nota se usan bien con el dedo (lista de días en móvil en lugar de una rejilla mensual apretada si hace falta).
- CA 12. Solo el dueño de la nota puede leerla, cambiarla o ver sus capturas (capturas servidas tras auth, no como archivos públicos).

## Fuera de alcance
- Varias notas por día, etiquetas, valoraciones de ánimo o plantillas.
- Mostrar P&L o resultados de operaciones en el calendario.
- Texto con formato (negrita, listas); solo texto plano con saltos de línea.
- Búsqueda en el texto de las notas.
- Compartir o exportar notas.
- Copias de seguridad de la carpeta de capturas más allá de las que ya tenga el servidor.
