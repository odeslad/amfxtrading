# 084 — Quitar las configs de los stats de la watchlist · Diseño

- frontend: borrar `StatsConfigBar.tsx` y `useStatsConfigs.ts`; `WatchlistStats` deja los filtros como estado simple (sin `configId` ni el envoltorio `edit`) y pierde la barra de configs y su separador; se va el CSS sin uso.
- backend: borrar `listConfigs`, `parseConfigs`, `replaceConfigs`, `StatsConfigInput` y sus tests; quitar las dos rutas de `routes/watchlist.ts`.
- db: quitar el modelo `WatchlistStatsConfig` y la relación en `User`; migración escrita a mano `DROP TABLE "watchlist_stats_configs"`.
- Despliegue: primero el frontend (deja de llamar a las rutas), luego el backend con la migración.
- Sin maqueta: solo quita un control de la pantalla actual.
