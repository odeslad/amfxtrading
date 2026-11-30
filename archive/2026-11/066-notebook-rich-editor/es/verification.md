# 066 — Editor enriquecido de la libreta · Verificación

| Tarea | Mecanismo | Resultado | Est | Real |
|---|---|---|---|---|
| 1 | vitest + lint/typecheck/test/build | ✅ | 0.75 SP | 0.25 SP |
| 2 | lectura manual | ✅ | 0.25 SP | 0.25 SP |
| 3 | script sobre los módulos reales + eslint + build | ✅ | 1 SP | 0.5 SP |
| 4 | eslint + build + Chrome sin ventana + revisión del usuario en local | ✅ | 2.5 SP | 2.5 SP |
| 5 | vitest + lint/typecheck/test/build | ✅ | 0.25 SP | 0.25 SP |
| 6 | script + Chrome sin ventana + eslint + build + revisión del usuario en local | ✅ | 1.25 SP | 1.5 SP |
| 7 | vitest + lint/typecheck/test/build | ✅ | 0.25 SP | 0.25 SP |
| 8 | Chrome sin ventana + eslint + build + revisión del usuario en local | ✅ | 2 SP | 2 SP |
| 9 | manual (validación del usuario) | ✅ | 1 SP | 0.5 SP |
| 10 | vitest + lint/typecheck/test/build | ✅ | 0.25 SP | 0.25 SP |
| 11 | manual | ✅ | 0.25 SP | 0.25 SP |
| **Total** | | | **9.75 SP** | **8.5 SP** |

## Tarea 1 — [backend] avance en texto normal
- `services/notebook-preview.ts`, usado por `listSummaries`; `notebook-preview.test.ts`, 6 tests ✅: marcas de bloque, énfasis y enlaces, escapes y entidades, nota plana antigua, saltos, longitud.
- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm test` ✅ (282 tests) · `npm run build` ✅. Una ejecución completa tuvo el fallo de tiempos conocido de `bridge/pipe-reader.test.ts` (ajeno, ver spec 065); la siguiente pasó entera.

## Tarea 2 — [docs]
- `.claude/CLAUDE.md` y `backend/docs/architecture.md` leídos en paralelo: nota en Markdown, avance en texto normal; coinciden.

## Tarea 3 — [frontend] Tiptap y reglas de abrir, guardar y pegar
- Siete paquetes `@tiptap/*` 3.35.1. `editor/noteMarkdown.ts` y `editor/pastedText.ts`, aún sin interfaz.
- Script en jsdom con los paquetes y módulos reales, 23 notas: todos los formatos, notas planas, símbolos, HTML, líneas sangradas, bloques de código, tablas, imágenes, definiciones de enlace, barras invertidas. Todas conservan su texto y un segundo abrir–guardar da el mismo Markdown ✅. El texto del PDF del usuario da un párrafo y una lista con las líneas unidas ✅; el texto plano sin "•" ni cortes no se toca ✅.
- **Desviación**: el código y el tachado se quedan en el editor sin botón, porque sin ellos se perdía un texto antiguo sangrado o entre comillas invertidas. Las etiquetas HTML dentro de un bloque de código se ven como `&lt;`; una tabla escrita a mano se ve en una línea.
- `npx eslint` ✅ · `npm run build` ✅.

## Tarea 4 — [frontend] el editor
- Componentes reales en Chrome sin ventana ✅: abrir no cambia nada; marcar una casilla guarda; cada botón de formato con `aria-pressed`; deshacer y rehacer; pegado de PDF, plano, HTML y Word; una imagen sola llega a la subida; enlace `javascript:` rechazado, `example.com` guardado como `https://example.com`.
- `npx eslint` ✅ · `npm run build` ✅, editor en su propio fichero (150 KB gzip).
- Revisión del usuario en local ✅ ("esta bien"). Queda para producción: teclado en iOS y subida real de imagen.
- **Desviación**: export con nombre y `.then` en `React.lazy`; títulos a `--text-2xl`.

## Tarea 5 — [backend] marcas de color en el avance
- 2 tests nuevos ✅: se quitan las marcas de la paleta (listas, negrita, dos líneas); las desconocidas, sin cerrar, vacías y escapadas se quedan como texto.
- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm test` ✅ · `npm run build` ✅.

## Tarea 6 — [frontend] color del texto
- Script sobre los módulos reales: listas, negrita, enlaces, títulos y marcas escapadas, desconocidas y sin cerrar vuelven igual; 800 mezclas al azar de colores, 0 diferencias ✅.
- Chrome sin ventana ✅: poner, cambiar y quitar color, color para lo que se escribe después, colores pegados descartados; lo probado en la tarea 4 sigue pasando. eslint ✅ · build ✅.
- **Encontrado y corregido (tarea 4)**: la negrita y la cursiva cruzadas volvían como texto `<em>` / `<strong>`; `overlapTags.ts` las lee y el avance las quita (commit de backend aparte).
- **Límites conocidos**: una negrita que acaba dentro de una palabra donde empieza o acaba un color muestra `**` al reabrir (13 de 400 mezclas al azar); negrita, cursiva y color cruzados fallaron en 4 de 400. El texto se conserva. Un código en línea con una marca de color gana una `\` visible.

## Tarea 7 — [backend] nota entera en los resúmenes
- Test de `listSummaries` ampliado. lint ✅ · typecheck ✅ · 285 tests ✅ · build ✅.

## Tarea 8 — [frontend] calendario con formato
- Chrome sin ventana con las vistas reales ✅: todos los formatos, listas anidadas, casillas, enlaces, marcas escapadas, HTML como texto, nota antigua, nota larga hasta el final, mes con tres líneas, móvil. eslint ✅ · build ✅. Guardar y reabrir en el editor da lo mismo tras compartir las reglas ✅.
- Revisión del usuario en local con notas reales ✅. Sin probar: iOS.

## Tarea 9 — [infra] validación en producción
- Backend subido primero y solo, después el frontend; los dos despliegues correctos. Para ello se reordenaron los commits locales. El usuario lo validó en producción (2026-11-30) ✅.

## Tarea 10 — [backend] sin avance
- Quitados `preview`, `previewOf` y `notebook-preview.ts`; documentos al día. lint ✅ · tipos ✅ · 276 tests ✅ · build ✅.

## Cierre
- Los dos builds pasan. Total: estimado 9.75 SP, real 8.5 SP. Calibración: las reglas y la subida costaron menos de lo estimado; el color algo más, por las marcas cruzadas.
- Acordado por el camino: color del texto y calendario con formato. Límites conocidos: ver la tarea 6. Nada pendiente por parte del usuario.
