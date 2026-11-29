# 066 — Editor enriquecido de la libreta · Diseño

## Enfoque
El `TextArea` de la nota del día pasa a ser un editor Tiptap. `notebook_notes.text` sigue guardando la nota, ahora en Markdown: sin migración, mismas rutas, mismo autoguardado.

### Alternativas
| Opción | A favor | En contra |
|---|---|---|
| **Tiptap + Markdown (elegida)** | Sin diseño propio, usa nuestro sistema; texto legible en la BD | Unos 152 KB gzip, bajo demanda |
| Tiptap + JSON o HTML | Ida y vuelta exacta | Ilegible sin el editor; las notas antiguas exigen marcar el formato |
| MDXEditor | Barra ya hecha | Estilo propio, más pesado |
| Lexical | Ligero | Más código nuestro |

### Dependencias (frontend, MIT, 3.35)
`@tiptap/core`, `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/markdown`, `@tiptap/extension-list`, `@tiptap/extensions`.

## Comprobado con los paquetes reales
- Título, negrita, cursiva, enlace, listas, casillas y cita vuelven igual; `breaks: true` conserva los saltos sueltos (guardados como dos espacios y un salto).
- Los enlaces `javascript:` pierden la dirección; `<script>` se descarta, no se ejecuta.
- **Párrafo vacío final**: el editor añade uno tras una lista o cita. Se recorta el final, y solo un cambio hecho por el usuario actualiza el borrador (AC 5).
- **El HTML en Markdown se interpreta**: una nota antigua con `<...>` perdería texto. El `<` suelto se escapa antes de cargar; el propio editor ya escribe `&lt;` (AC 7, AC 12).
- `*`, `_`, `<` y `&` se guardan escapados (`\*`, `&lt;`), así que el avance lo deshace (AC 11).

## Backend
- `services/notebook-preview.ts`: `previewOf(markdown)` quita marcas de bloque, énfasis, direcciones de enlaces y escapes, decodifica las entidades, junta líneas vacías y corta en `PREVIEW_LENGTH`. Sin dependencias. `services/notebook.ts` lo usa; contratos sin cambios.

## Frontend
- `features/notebook/editor/NoteEditor.tsx`: props `markdown`, `invalid`, `compact`, `onChange`, `onBlur`; se carga con `React.lazy` desde `DayNote` (AC 14), único motivo de su default export.
- `editor/EditorToolbar.tsx` (`aria-pressed` en los formatos activos) y `editor/LinkPopover.tsx` (dirección, Apply, Remove, Open).
- `editor/noteMarkdown.ts`: escapar al cargar, recortar al guardar.
- `editor/pastedText.ts`: solo para texto plano. Las líneas con "•" pasan a elementos de lista; una línea se une a la anterior cuando esta no acaba en `.`, `:`, `;`, `?` o `!` y la siguiente empieza en minúscula. Ctrl+Z lo deshace (AC 9).
- Los archivos pegados en el editor se dejan al pegado de la nota del día (AC 10).
- Los enlaces se abren en otra pestaña con `noopener noreferrer`: Ctrl+clic en escritorio, Open en el recuadro en móvil (AC 12).
- `DayNote`: el límite de 20 000 se aplica al Markdown (AC 15); el editor ocupa el alto.
- Iconos nuevos en `shared/ui/icons`.

## Color del texto (añadido tras la revisión local de la tarea 4)
- Se guarda como `{green}texto{/}` alrededor del texto, solo con los nombres green, red, orange, blue y gold: ni HTML ni CSS en la nota. Una marca escrita como texto se guarda escapada (`\{`) y se abre como texto (AC 17). Las marcas cuentan para el límite de 20 000.
- Alternativas: resaltado `==texto==` (un solo color); `<span style>` (HTML en la nota); selector libre (se lee mal sobre el fondo oscuro).
- `editor/textColor.ts`: marca de Tiptap con sus reglas de Markdown, pintada con un atributo de datos y coloreada en CSS con las variables de diseño; sin `parseHTML` para estilos pegados. Sin dependencias nuevas.
- `editor/ColorRow.tsx`: fila bajo la barra, que abre el botón "A"; cinco colores y una X. Abrirla cierra la fila del enlace y al revés.
- `previewOf` quita las marcas antes de deshacer los escapes.
- **Notas ya guardadas**: ninguna tiene colores; una nota con `{green}` escrito a mano antes de esta tarea tomaría el color.

## Calendario con formato (añadido tras la revisión de la tarea 6)
- **Contrato**: cada resumen gana `text`, la nota entera. `preview` sigue hasta publicar el frontend nuevo, porque el antiguo lo lee mientras el backend se despliega primero; después se quita junto con `previewOf`.
- `noteTokens.ts` lee el Markdown con `marked` y las mismas reglas de color y de cruces que el editor (`editor/noteColors.ts`, `editor/noteOverlaps.ts`, sin Tiptap). `NoteText.tsx` dibuja los tokens como elementos de React, nunca como HTML: `NoteText` en la semana, `NoteLines` en el mes.
- **Dependencia**: `marked` 17 (MIT), ya instalada por `@tiptap/markdown`, ahora declarada.
- El calendario no carga el editor (AC 14).

## Archivos
Backend: `services/notebook.ts`, `services/notebook-preview.ts` y su test. Frontend: `features/notebook/DayNote.tsx`, `features/notebook/editor/*`, `shared/ui/icons`, `package.json`. Docs: `.claude/CLAUDE.md`, `backend/docs/architecture.md`.

## Riesgos
- Unir líneas es una heurística: puede unir alguna que se quería separada.
- Teclado y selección en iOS se validan en el móvil del usuario.
- El frontend no tiene tests: la ida y vuelta y las reglas de pegado se comprueban con un script sobre los módulos reales, y se registra.

## Maqueta
https://claude.ai/artifact/JgoCGbiy2sWqPLR3LmUEut, fila "066 · Rich text editor": `EditorDay`, `EditorEmpty`, `EditorLink`, `EditorTooLong`, `EditorMobile`, `EditorColor`, `EditorColorMobile`; fila "066 · Formatted calendar": `WeekFull`, `WeekFullMobile`, `MonthFormat`.
