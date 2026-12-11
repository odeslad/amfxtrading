# 105 — Cuentas y posiciones fijadas en el header · Diseño

## Maqueta

Aprobada por el usuario el 2026-12-11: https://claude.ai/artifact/Ld1FaS6XGN4sWPfi17KMXh

- **Desktop · pinned accounts and positions in the header** (`Main.dc.html`): header con AMFX, las cuentas fijadas (icono de cuenta + profit arriba, broker abajo en blanco 10 px semibold), las posiciones fijadas (símbolo + P&L arriba, broker abajo en gris 9 px) y el menú de usuario a la derecha; Journal › Accounts con un botón de pin por fila (naranja si está fijada).

Sin pantalla de móvil: el móvil queda como hoy.

## Enfoque

Solo frontend. No cambia el backend, el EA ni el contrato: los mensajes de cuenta ya llegan a todos los clientes por el WebSocket.

### Fijados de cuentas — `lib/pinnedAccounts.ts` (nuevo)
Misma forma que `lib/pinnedPositions.ts`: un store de módulo en `localStorage` (`accounts.pinned`, lista de brokers en el orden en que se fijaron), `usePinnedAccounts()` con `useSyncExternalStore` y `toggleAccountPin(broker)`. Sin limpieza: una cuenta fijada se queda hasta que se suelta (CA 7).

Alternativa: un único store genérico para los dos. Descartada por ahora: cada store son ~30 líneas y las posiciones tienen su propia limpieza; un helper común sería una abstracción prematura.

### Profit en vivo de las cuentas fijadas — `app/layout/usePinnedAccountProfit.ts` (nuevo)
Escucha los mensajes `account` con `useWs` y guarda `{ profit, currency }` solo de los brokers fijados, así los mensajes de otras cuentas no provocan renders. Un broker sin mensaje todavía muestra `—`. Es la misma fuente que la columna Profit de Journal › Accounts (`account.profit`).

### Header — `app/layout/PinnedBar.tsx` (sustituye a `PinnedPositions.tsx`)
- Va dentro del `<header>`, entre la marca y la barra de usuario; `flex: 1; min-width: 0`, desplazamiento horizontal con el scrollbar de 6 px del proyecto y `white-space: nowrap` (CA 6). No pinta nada si no hay fijados (CA 2).
- Primero las cuentas y después las posiciones (CA 7). Cada elemento es un `NavLink` de dos líneas:
  - cuenta: icono de cuenta + profit (verde ≥ 0, rojo < 0, mono 11 px) / broker (10 px, `--text`, 500) → `/journal?broker=<broker>` (CA 5);
  - posición: símbolo (color del lado) + P&L / broker (9 px, `--muted`) → `/chart?broker&symbol` como hoy (CA 4).
- Mantiene la limpieza de la spec 090 para las posiciones fijadas (se mueve tal cual desde `PinnedPositions`).
- Oculto en móvil (`max-width: 768px`) por CSS; allí el header queda como hoy.
- Estilos en `PinnedBar.module.css`, solo con las variables del sistema de diseño.

### Menú lateral
`AppLayout.tsx` quita el bloque `.pinned` y su CSS (`.pinned`, `.sidebar:hover .pinned`). Se borran `PinnedPositions.tsx` y su módulo CSS.

### Botón de pin en Journal › Accounts
`AccountPinToggle.tsx` (nuevo, junto a `PinToggle.tsx`): el mismo `IconButton` (`variant="bare"`, tono `active` si está fijada, `aria-pressed`), con las etiquetas "Pin account to header" / "Unpin account from header"; evita que el clic y el doble clic lleguen a la fila. Una primera columna estrecha en la tabla de escritorio de `Accounts.tsx` (no en `AccountCard`, porque el móvil queda fuera). Las etiquetas del pin de posiciones cambian de "side menu" a "header".

### Journal abierto desde una cuenta fijada
`JournalPage` lee `?broker=` solo al montarse. Si el usuario ya está en Journal, pulsar una cuenta fijada solo cambia la query, así que el efecto tiene que ejecutarse también cuando `searchParams` trae `broker` (dependencia de `searchParams`, limpiando la query después) y pasar a la pestaña Positions.

## Archivos

- nuevos: `frontend/src/lib/pinnedAccounts.ts`, `frontend/src/app/layout/usePinnedAccountProfit.ts`, `frontend/src/app/layout/PinnedBar.tsx`, `PinnedBar.module.css`, `frontend/src/features/journal/AccountPinToggle.tsx`
- cambian: `frontend/src/app/layout/AppLayout.tsx`, `AppLayout.module.css`, `frontend/src/features/journal/Accounts.tsx`, `JournalPage.tsx`, `PinToggle.tsx`
- se borran: `frontend/src/app/layout/PinnedPositions.tsx`, `PinnedPositions.module.css`
- docs: las notas de frontend de `.claude/CLAUDE.md` no se ven afectadas.

## Riesgos

- Muchos fijados en el header: se desliza, y el menú de usuario nunca se encoge (`flex-shrink: 0`).
- El profit de la cuenta es tan reciente como los mensajes de cuenta (1 s), igual que hoy en Journal › Accounts.
