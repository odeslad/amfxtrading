# 069 — Week y Month P&L, y columnas de Accounts · Diseño

## Enfoque
Week y Month P&L reutilizan la spec 068: la misma fórmula y los inicios de jornada guardados en `account_day_starts`. No hay tabla nueva para los inicios. El inicio del periodo es el inicio guardado de su primera jornada (o el primero guardado después dentro del periodo). Antes de la spec 068 no hay inicios, así que la semana y el mes en curso toman una vez el equity de la foto diaria (`balances`). Las columnas ocultas son un campo más de los ajustes de display.

## Por capa

### db
- `settings_display.hiddenAccountColumns text[] NOT NULL DEFAULT '{}'`: claves de las columnas de Accounts apagadas. Migración aditiva escrita a mano.

### backend
- `services/trading-day.ts`: `tradingWeekAt(ms)` y `tradingMonthAt(ms)` dan el día de Madrid de la primera jornada del periodo (lunes; día 1) como medianoche UTC, con el instante en que empieza (23:00 de Madrid del día anterior).
- `store/day-pnl.ts` añade un inicio de periodo por broker para `week` y `month`, junto al del día:
  - Se resuelve cuando la entrada del día queda lista (arranque, reinicio, cambio de jornada): la primera fila de `account_day_starts` del broker con `day` entre el primer día del periodo y hoy → su `equity`, `takenAt`, `operations`.
  - Si esa fila es posterior al primer día del periodo Y el broker no tiene ninguna fila antes del periodo (la spec 068 aún no existía), el inicio es la fila de `balances` del broker del día UTC anterior al primer día del periodo (la foto tomada hacia las 23:00–01:00 de Madrid): `equity`, `takenAt` = el instante de inicio del periodo, `operations` = suma de las operaciones de balance desde 48 h antes de ese instante hasta él.
  - Sin inicio → `null`.
  - Cada periodo lleva su propia suma de `operations` (misma regla de ventana de 48 h que el día), refrescada por `refreshOperations` con la del día.
  - `update`/`peek` devuelven `{ day, week, month }`; cada uno es `equity − inicio − (operations − startOperations)` o `null`.
- `index.ts` / `ws.ts`: el mensaje `account` gana `weekPnl` y `monthPnl` junto a `dayPnl`; `null` si el pipe no está vivo. Aditivo: un frontend anterior los ignora.
- `routes/settings.ts`: `display.hiddenAccountColumns` se lee y guarda como `hiddenBrokers`; se valida como lista de claves de columna conocidas sin `broker` (clave desconocida → 400).

### frontend
- `Accounts.tsx`: `livePnl` guarda `{ day, week, month }` por broker; columnas `weekPnl` y `monthPnl` tras `dayPnl`, con su color y orden. Las columnas visibles se filtran con `hiddenAccountColumns` de los ajustes de display ya cargados (`useDisplaySettings`).
- `AccountCard.tsx`: campos Week y Month P&L tras Day P&L; un campo cuya columna está apagada no se dibuja. La fila de resumen (Broker, Tr. / Or., P&L) se queda siempre.
- Settings: nueva sección **Journal** ("Accounts columns") con un `Section` y un `Toggle` por columna, en dos columnas en escritorio y una en móvil; Broker siempre encendida y deshabilitada, así siempre queda al menos una. Se guarda con el autoguardado existente de los ajustes de display.
- Una lista compartida de claves y etiquetas de las columnas de Accounts (`features/journal/accountColumns.ts`) la usan la tabla, las tarjetas y Settings.

## Flujo de datos
Pipe del EA `account` → `dayPnl.update` (día, semana, mes) → WS `account { dayPnl, weekPnl, monthPnl }` → Accounts. Settings → `PUT /settings` (`display.hiddenAccountColumns`) → Accounts lo lee al cargar y al cambiar los ajustes.

## Maqueta
https://claude.ai/artifact/DyKjdAdxWq69jt824vojbc — artboards: Accounts · desktop, Accounts · mobile (tarjeta abierta), Settings › Journal · desktop, Settings › Journal · mobile.

## Riesgos
- El inicio desde la foto de esta semana y este mes se toma en otro momento que las 23:00 (el día UTC acaba a la 01:00 de Madrid): la cifra puede desviarse lo que movieron las posiciones abiertas en esas horas, solo hasta la semana y el mes siguientes.
- Un broker cuyo primer inicio guardado en el periodo es tardío (apagado el lunes) cuenta la semana desde ese inicio: lo anterior no cuenta.
- El contrato EA ↔ backend no cambia.
