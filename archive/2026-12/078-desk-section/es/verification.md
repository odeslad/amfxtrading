# 078 — Sección Desk · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1. [frontend] Sección Desk | lint + build + prueba local | `npm run lint` · `npm run build` · entorno local (backend 3001 con todas las features apagadas, Vite 5174) | ✅ pasa | Menú principal Journal · Chart · Desk · Settings; `/desk` abre Watchlist en escritorio y la lista en el móvil; apartados en `/desk/<apartado>`; las direcciones antiguas redirigen con sus opciones (`RedirectKeepingSearch`), `/schemas` → `/desk/watchlist?tab=schemas`. Comprobado por el usuario en local (Engine dentro de Desk). Desvíos de la maqueta: sin cabecera de título en escritorio (cada apartado ya muestra sus pestañas), solo en el móvil junto a la flecha de vuelta. | 2,5 SP | 0,75 SP |
| 2. [infra] Validación en producción | manual | push `a882fb5` (frontend) | ✅ pasa | Validada por el usuario el 2026-12-06 ("la desk buena"). Después, fuera de esta spec, Schemas pasó a ser una parte propia de Desk (`debc760`). | 0,25 SP | 0,25 SP |
| 3. [specs] Cierre | manual | `git mv` a `archive/2026-12/` | ✅ pasa | — | 0,25 SP | 0,1 SP |

**Total**: Est 3 SP · Real 1,1 SP. Calibración: un cambio de rutas que reutiliza pantallas y piezas compartidas (`NavList`) cuesta un tercio de lo estimado.
