# 088 — Sincronización de velas plegable · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/shared/ui/Section src/dev` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; `collapsible` / `open` / `onToggle` / `summary`, acciones fuera del botón de plegado; ejemplo en `/dev/ui` | 0,5 | 0,25 |
