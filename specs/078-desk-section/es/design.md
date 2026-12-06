# 078 — Sección Desk · Diseño

## Enfoque
Solo frontend. Un nuevo `features/desk/DeskPage.tsx` es una ruta contenedora como Settings: `NavList` a la izquierda (escritorio) y un `<Outlet />` con el apartado elegido; en el móvil, la lista sola en `/desk` y el apartado con una flecha de vuelta en `/desk/<apartado>`. Las cuatro páginas (`WatchlistPage`, `StatsPage`, `EnginePage`, `NotebookPage`) entran sin cambios; sus opciones `?tab=`/`?view=` siguen funcionando porque usan `useSearchParams`, que va con la dirección actual.

Alternativa valorada: la dirección `?section=` de Settings (`/desk?section=watchlist`). Descartada: Watchlist y Notebook ya usan la query para sus propias opciones, y una ruta por apartado es más limpia para enlazar y guardar.

## frontend
- `app/Router.tsx`:
  - `/desk` → `DeskPage` con hijas `watchlist`, `stats`, `engine`, `notebook`; la ruta índice abre `watchlist` en escritorio y la lista en el móvil.
  - Rutas antiguas → `RedirectKeepingSearch` (componente pequeño en `app/`) a `/desk/<apartado>` con la misma query: `/watchlist`, `/stats`, `/engine`, `/notebook`; `/schemas` → `/desk/watchlist?tab=schemas`.
- `features/desk/DeskPage.tsx` + `DeskPage.module.css`: `NavList` (`heading="Desk"`, `hrefOf` → `/desk/<apartado>`, `onSelect` → `navigate`), la cabecera con el título del apartado, lista y vuelta en el móvil como en `SettingsPage`. El apartado sale de la dirección (`useMatch`).
- `app/layout/AppLayout.tsx`: `NAV` pasa a Journal, Chart, Desk (`/desk`, nuevo `IconDesk`), Settings; la misma lista alimenta la barra inferior del móvil.
- `shared/ui/icons.tsx`: `IconDesk` (el contorno de una mesa, como en la maqueta).
- Los enlaces de la app a las direcciones antiguas (hoy no hay más que el menú y la redirección de `/schemas`) se buscan durante la tarea; cualquiera que aparezca apunta a `/desk/...`.

## Archivos
`app/Router.tsx` · `app/RedirectKeepingSearch.tsx` (nuevo) · `app/layout/AppLayout.tsx` · `shared/ui/icons.tsx` · `features/desk/DeskPage.tsx` + `.module.css` (nuevos).

## Riesgos
- La lista lateral ocupa unos 200 px en escritorio: Watchlist y el calendario de Notebook quedan algo más estrechos.
- Una página que se estila para todo el ancho (padding, su propio contenedor) puede necesitar recortar su margen exterior dentro de Desk; solo espaciado, nunca lo que muestra.
- Las páginas se cargan igual que hoy (sin lazy); sin dependencias nuevas.

## Maqueta
https://claude.ai/artifact/EsNmmsd6MK8o8GZRJdGory — aprobada el 2026-12-06.
- Escritorio · Desk › Watchlist: menú principal Journal, Chart, Desk, Settings; lista de Desk a la izquierda, apartado a la derecha con su dirección.
- Móvil · lista de Desk: los cuatro apartados en lista; barra inferior Journal, Chart, Desk, Settings.
- Móvil · Desk › Engine: el apartado con una flecha de vuelta a la lista.
