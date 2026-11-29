# 066 — Editor enriquecido de la libreta · Verificación

| Tarea | Mecanismo | Resultado | Est | Real |
|---|---|---|---|---|
| 1 | vitest + lint/typecheck/test/build | ✅ | 0.75 SP | 0.25 SP |
| 2 | lectura manual | ✅ | 0.25 SP | 0.25 SP |
| 3 | script sobre los módulos reales + eslint + build | ✅ | 1 SP | 0.5 SP |
| 4 | eslint + build + Chrome sin ventana + revisión del usuario en local | ✅ | 2.5 SP | 2.5 SP |
| 5 | vitest + lint/typecheck/test/build | ✅ | 0.25 SP | 0.25 SP |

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
- **Desviación**: export con nombre y `.then` en `React.lazy`; el formulario de enlace es una fila bajo la barra en lugar de un recuadro flotante; títulos a `--text-2xl`.

## Tarea 5 — [backend] marcas de color en el avance
- 2 tests nuevos ✅: se quitan las marcas de la paleta (listas, negrita, dos líneas); las desconocidas, sin cerrar, vacías y escapadas se quedan como texto.
- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm test` ✅ · `npm run build` ✅.
