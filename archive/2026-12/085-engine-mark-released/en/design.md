# 085 — Engine mark: managed or released · Design

## Approach
The backend knows which tickets the engine manages (its live entries). It adds `engineManaged: boolean` to each position it sends; the frontend greys the gear when it is `false`.

## Backend
- `engine/engine.ts`: `isEngineManaged(broker, ticket): boolean` — true when a live entry of that broker has that ticket.
- `index.ts`: on each `positions` message, run `syncEnginePositions` **before** the WS broadcast, so a change by hand detected on this message already goes out as released.
- `ws/ws.ts` `broadcastPositions`: each position gets `engineManaged: isEngineManaged(broker, p.ticket)`.
- `GET /positions/live` (`routes/positions.ts`): the same field, so the first load matches.
- Contract: one new field on `positions`; the EA is not touched.

## Frontend
- Position type: `engineManaged?: boolean`.
- `EngineMark` gets `released?: boolean`: grey (`--disabled`) and the hover text "Opened by the engine · left to you"; otherwise blue and "Managed by the engine" (closed trades keep "Opened by the engine").
- `OpenPositions`, `PendingOrders`, `PositionCard`, `OrderCard`: `<EngineMark released={p.engineManaged === false} />`.

## Mockup
https://claude.ai/artifact/1Nk2y5dkYAk6R4wjfkYKW2 — desktop Positions table (managed, released, manual) and mobile cards.
Icon: option A (rounded gear) replaces the old gear everywhere, closed trades included.

## Risks
- With `FEATURE_ALERTS=false` (local backend) the engine does not sync, so every engine position shows as released locally. Acceptable.
