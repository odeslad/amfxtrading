# 066 — Editor enriquecido de la libreta · Verificación

| Tarea | Mecanismo | Resultado | Est | Real |
|---|---|---|---|---|
| 1 | vitest + lint/typecheck/test/build | ✅ | 0.75 SP | 0.25 SP |
| 2 | lectura manual | ✅ | 0.25 SP | 0.25 SP |
| 3 | script sobre los módulos reales + eslint + build | ✅ | 1 SP | 0.5 SP |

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
