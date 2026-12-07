# 087 — Filtro de pares de la watchlist · Tareas

Cada tarea es un commit convencional. Solo frontend.

- [x] 1. [frontend] Mover las fichas de pares del engine a `shared/ui/PairPicker` (y a `/dev/ui`); Engine › Settings lo usa sin cambios · **Verificar:** lint + build + vitest · **Est:** 0,5 SP
- [x] 2. [frontend] Filtro Pairs en la watchlist: control, panel por broker, filas y Total R filtrados, guardado en el dispositivo · **Verificar:** lint + build + vitest + prueba local contra la BD de producción · **Est:** 1,5 SP
- [x] 3. [frontend] Mismo filtro Pairs en Watchlist › Stats, con la elección compartida · **Verificar:** lint + build + vitest · **Est:** 0,5 SP
- [ ] 4. [infra] Push del frontend y **validar en producción**: apagar pares en Watchlist, ver "N/M", que cambien filas y Total R, que al recargar se conserve, con Broker = uno solo sale su bloque, panel en móvil; los gráficos de Stats siguen la misma elección; Pairs de Engine › Settings sigue funcionando · **Verificar:** manual (validación del usuario) · **Est:** 0,25 SP
- [ ] 5. [specs] Anotar Est vs Real, cerrar y archivar · **Verificar:** manual · **Est:** 0,1 SP

**Estimación total**: 2,85 SP
