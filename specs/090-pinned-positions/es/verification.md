# 090 — Posiciones fijadas en el menú lateral · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/app/layout src/lib/pinnedPositions* src/features/journal` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 25 tests pasan (5 nuevos de limpieza de fijadas); feed montado en `AppLayout`, fijadas en `positions.pinned`, lista oculta hasta abrir el menú, una fijada sale 5 s después de que su broker deje de reportarla | 1,5 | 0,5 |
