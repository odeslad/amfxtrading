# 066 — Editor enriquecido de la libreta · Tareas

Cada tarea es un commit convencional. El proyecto compila tras cada tarea. Las tareas de capas distintas no comparten commit. Orden de despliegue: backend → frontend.

- [x] 1. [backend] `previewOf` en `services/notebook-preview.ts`, usado por los resúmenes de notas · **Verificar:** vitest (marcas, escapes, entidades, enlaces, notas planas antiguas, longitud) + lint/typecheck/test/build · **Est:** 0.75 SP
- [x] 2. [docs] `.claude/CLAUDE.md` y `backend/docs/architecture.md`: la nota es Markdown, avance en texto normal · **Verificar:** lectura manual, los dos documentos coinciden · **Est:** 0.25 SP
- [x] 3. [frontend] Añadir los paquetes de Tiptap, `noteMarkdown.ts` y `pastedText.ts` · **Verificar:** script sobre los módulos reales (ida y vuelta, notas antiguas, `<` suelto, "•" y líneas cortadas pegadas) + eslint + build · **Est:** 1 SP
- [x] 4. [frontend] `NoteEditor` con barra, iconos y recuadro de enlace, cargado bajo demanda en `DayNote`; se mantienen pegado de imagen, autoguardado y límite · **Verificar:** eslint + build (editor en su propio fichero) + revisión del usuario en local contra la maqueta, escritorio y ancho móvil · **Est:** 2.5 SP
- [x] 5. [backend] `previewOf` quita las marcas de color y deja como texto las escapadas · **Verificar:** vitest + lint/typecheck/test/build · **Est:** 0.25 SP
- [x] 6. [frontend] Color del texto: marca con sus reglas de Markdown, botón "A" y fila de colores · **Verificar:** script sobre los módulos reales (ida y vuelta con listas, negrita y enlaces, marcas escapadas, colores pegados) + eslint + build + revisión del usuario en local contra la maqueta · **Est:** 1.25 SP
- [x] 7. [backend] Los resúmenes llevan la nota entera en `text`, junto a `preview` · **Verificar:** vitest + lint/typecheck/test/build · **Est:** 0.25 SP
- [x] 8. [frontend] `NoteText` y `NoteLines`: la nota con su formato en semana y mes · **Verificar:** Chrome sin ventana con las vistas reales (formatos, nota antigua, HTML, nota larga, mes, móvil) + eslint + build + revisión del usuario en local contra la maqueta · **Est:** 2 SP
- [ ] 9. [infra] Push a `master` (backend primero, solo; frontend cuando el usuario lo pida) y **validar en producción**: las notas antiguas se abren enteras y no cambian al recargar; cada botón y atajo; marcar una casilla y recargar; pegar desde Word, una web y un PDF; pegar una imagen; enlaces; colores; notas enteras con formato en la semana y tres líneas en el mes; teclado y barra en móvil; una nota por encima del límite no se guarda · **Verificar:** manual (validación del usuario) · **Est:** 1 SP
- [ ] 10. [backend] Quitar `preview` y `previewOf`, con el frontend ya publicado; documentos al día · **Verificar:** vitest + lint/typecheck/test/build · **Est:** 0.25 SP
- [ ] 11. [specs] Registrar Est vs Actual en `verification.md` (los dos idiomas), marcar la spec cerrada y archivarla en `archive/YYYY-MM/` · **Verificar:** manual · **Est:** 0.25 SP

**Estimación total**: 9.75 SP
