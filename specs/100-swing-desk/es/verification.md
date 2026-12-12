# 100 — Swing en el desk · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | lint + typecheck + test + build | `npm run lint`, `npm run typecheck`, `npx vitest run`, `npm run build` | ✅ | Todo limpio, 449 tests pasan (nuevo: leyenda de swing desde los ajustes de swing, con los TPs). `legend` recibe los ajustes de la estrategia; `GET /strategies` pasa a cada estrategia los suyos; la leyenda de swing gana la línea de TP (`none` si es 0). | 0,75 | 0,25 |
