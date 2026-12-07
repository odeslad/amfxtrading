# 085 — Marca del engine: gestionada o soltada · Diseño

## Enfoque
El backend sabe qué tickets gestiona el engine (sus entradas vivas). Añade `engineManaged: boolean` a cada posición que envía; el frontend pone el engranaje en gris cuando es `false`.

## Backend
- `engine/engine.ts`: `isEngineManaged(broker, ticket): boolean` — true cuando una entrada viva de ese broker tiene ese ticket.
- `index.ts`: en cada mensaje `positions`, ejecutar `syncEnginePositions` **antes** del envío por WS, para que un cambio a mano detectado en ese mensaje ya salga como soltada.
- `ws/ws.ts` `broadcastPositions`: cada posición lleva `engineManaged: isEngineManaged(broker, p.ticket)`.
- `GET /positions/live` (`routes/positions.ts`): el mismo campo, para que la primera carga coincida.
- Contrato: un campo nuevo en `positions`; el EA no se toca.

## Frontend
- Tipo de posición: `engineManaged?: boolean`.
- `EngineMark` recibe `released?: boolean`: gris (`--disabled`) y el texto "Opened by the engine · left to you"; si no, azul y "Managed by the engine" (las cerradas mantienen "Opened by the engine").
- `OpenPositions`, `PendingOrders`, `PositionCard`, `OrderCard`: `<EngineMark released={p.engineManaged === false} />`.

## Maqueta
https://claude.ai/artifact/1Nk2y5dkYAk6R4wjfkYKW2 — tabla de Positions en escritorio (gestionada, soltada, manual) y tarjetas de móvil.
Icono: opción A (engranaje redondeado) sustituye al antiguo en todas partes, cerradas incluidas.

## Riesgos
- Con `FEATURE_ALERTS=false` (backend local) el engine no sincroniza, así que en local todas las posiciones del engine salen soltadas. Aceptable.
