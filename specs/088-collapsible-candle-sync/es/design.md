# 088 — Sincronización de velas plegable · Diseño

## Enfoque
Solo frontend.
- **`shared/ui/Section`** gana `collapsible`, `open` y `onToggle` opcionales: la cabecera pasa a ser un botón (`aria-expanded`) con flecha ▸ / ▾ y el cuerpo solo se pinta abierto. `summary` (opcional) se ve en la cabecera mientras está plegado. Sin `collapsible` no cambia nada para quien ya lo usa. Se muestra en `/dev/ui`.
- **`DataSyncTab`**: los brokers abiertos en `useLocalStorage('settings.dataSync.open', [])`; cada `BrokerBlock` pasa `collapsible` si está conectado, el resumen (`M5 n · M15 n · H1 n · H4 n · D1 n · última sincronización`, o la `ProgressBar` de la temporalidad en curso mientras sincroniza) y Sync selected como acción solo abierto. Expand all / Collapse all como `LinkButton` junto al aviso.
- Las temporalidades marcadas siguen en el estado de `BrokerBlock`; cerrar un bloque las conserva.

## Archivos
`shared/ui/Section/Section.tsx` + `.module.css`, `dev/UiCatalogPage.tsx`, `features/settings/DataSyncTab.tsx` + su CSS.

## Riesgos
- El clic de la cabecera no debe saltar desde los botones de acción: las acciones quedan fuera del botón de plegado.

## Maqueta
https://claude.ai/artifact/Y9Ljb2bx5zyDKBZjEJJkDm — aprobada. Pantallas: 1 escritorio todo plegado, uno sincronizando · 2 escritorio uno abierto · 3 móvil plegado.
