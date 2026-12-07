# 075 — Watchlist: pantalla dividida, día de la lista y entrada activa · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real (SP) |
|---|---|---|---|---|---|
| 1 | vitest + build + velas reales | `npm test`, `npm run build`, `npm run lint`, `npm run typecheck`, script por el túnel (04/12) | ✅ | tests nuevos de `parseDay` e `isActive`; pasan 331 tests; el 04/12 reconstruye 49 pares (14 en darwinex), el Day R de GBPNZD 1.99 = la suma de su detalle de la 074; 6,4 s con cuatro pares a la vez | 2 / 0.75 |
| 2 | build + lint | `npm run build`, `npx eslint src/features/watchlist src/shared/ui/Data` | ✅ (revisión visual en producción, tarea 3) | selector Day (no se recuerda), lista de un día pasado por REST, nota `Day dd/mm from HH:00 · … · live / at 23:00 close`, detalle abierto en el día de la lista, división 2/3 · 1/3 con dos scrolls en escritorio, `StatusDot` gana un estado `active` naranja parpadeante | 3 / 0.75 |

## Cierre

- Tarea 3 — validación en producción: ✅ validada por el usuario el 2026-12-07 (ese día el engine operó DEMO: 36 operaciones). Est 0,5 SP · Real 0,5 SP.
- Tarea 4 — cierre y archivo: ✅. Est 0,25 SP · Real 0,25 SP.

**Total**: Est 5,75 SP · Real 2,25 SP. Calibración: la implementación llevó en torno al 30 % de lo estimado; la validación esperó a tener datos de mercado en vivo.
