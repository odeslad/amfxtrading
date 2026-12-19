# 112 — Histórico de Forex Tester en Backtest · Verificación

## Tarea 1 — `services/forextester.ts` · ✅ pasa

- **Mecanismo:** vitest + lint + typecheck + build.
- **Comandos** (en `backend/`): `npx vitest run src/services/forextester.test.ts` · `npm run lint` · `npm run typecheck` · `npm run build` · `npx vitest run`.
- **Evidencia:** pasan los 29 tests del archivo nuevo (una línea buena, 12 tipos de línea mala, el desfase a los dos lados de los cambios de marzo y noviembre y en 2015, las dos horas comprobadas contra FTMO, la semana que abre el lunes a las 00:00 en las dos estaciones, bloques H4 desde las 00:00, una D1 por fecha sin domingo, W1 en el domingo anterior a su lunes, grupos cortos conservados, la entrada sin tocar, velas desordenadas rechazadas). Lint limpio, typecheck OK, build OK, la suite entera pasa: 538 tests en 59 archivos.
- **Est vs Actual:** 2 SP vs 1 SP — tres funciones puras pequeñas, sin sorpresas en los archivos.
