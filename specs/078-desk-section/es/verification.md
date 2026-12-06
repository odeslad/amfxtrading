# 078 — Sección Desk · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1. [frontend] Sección Desk | lint + build + prueba local | `npm run lint` · `npm run build` · entorno local (backend 3001 con todas las features apagadas, Vite 5174) | ✅ pasa | Menú principal Journal · Chart · Desk · Settings; `/desk` abre Watchlist en escritorio y la lista en el móvil; apartados en `/desk/<apartado>`; las direcciones antiguas redirigen con sus opciones (`RedirectKeepingSearch`), `/schemas` → `/desk/watchlist?tab=schemas`. Comprobado por el usuario en local (Engine dentro de Desk). Desvíos de la maqueta: sin cabecera de título en escritorio (cada apartado ya muestra sus pestañas), solo en el móvil junto a la flecha de vuelta. | 2,5 SP | 0,75 SP |
