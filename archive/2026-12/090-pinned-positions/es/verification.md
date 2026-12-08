# 090 — Posiciones fijadas en el menú lateral · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/app/layout src/lib/pinnedPositions* src/features/journal` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 25 tests pasan (5 nuevos de limpieza de fijadas); feed montado en `AppLayout`, fijadas en `positions.pinned`, lista oculta hasta abrir el menú, una fijada sale 5 s después de que su broker deje de reportarla | 1,5 | 0,5 |
| 2 | lint + build + vitest | `eslint src/features/journal src/features/chart src/lib src/shared/ui/icons.tsx` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 25 tests pasan; `PinToggle` (`IconPin` gris / naranja) en la primera columna de Positions y junto al símbolo en las tarjetas de móvil; Pin / Unpin en el menú del gráfico solo para posiciones de mercado | 1 | 0,5 |
| 3 | manual (validación del usuario) | push `daefd9c`, deploy del frontend | ✅ usuario: "perfecto" | 0,25 | 0,1 |
| 4 | manual | cerrar y archivar | ✅ | 0,1 | 0,1 |

**Total**: Est 2,85 SP · Real 1,2 SP. Calibración: reutilizar el almacén en vivo y el constructor del menú deja una función entre pantallas cerca de un punto.
