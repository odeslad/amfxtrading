# 104 — Un EA de estado que mantiene el ritmo · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: solo el EA (el pipeline compila, distribuye y recarga los terminales).

- [x] 1. [ea] Vuelta de 100 ms ligera: el EA lleva la vela en curso de cada par y temporalidad (vela nueva por `TimeCurrent()` en M5–D1, máximo y mínimo con el bid), la corrige con MT4 una vez por segundo y monta el lote con `StringAdd`; mismo formato de mensaje; aviso de vueltas lentas (> 300 ms, como mucho una línea cada 10 s); versión 3.19 · **Verificar:** compilación del pipeline (MetaEditor) + revisión de que los campos del lote coinciden con la v3.18 · **Est:** 2 SP
- [x] 2. [ea] Ficheros a trocitos: cada 60 s una ronda escribe `account.json` y después un fichero de velas (100 barras) por vuelta; `history.json` solo cuando cambia y al arrancar; se quita `positions.json` · **Verificar:** compilación del pipeline (MetaEditor) · **Est:** 1 SP
- [ ] 3. [infra] Push de `master` (solo el pipeline del EA) y **validación en producción**: los terminales cargan la v3.19 (pestaña Expertos); `pipe_samples` muestra cerca de 600 lotes y 60 posiciones/cuentas por minuto por broker con `maxGapS` < 1 s; la vela en curso del gráfico coincide con MT4 en M5 y H1; los ficheros de velas y `history.json` siguen actualizándose; en la próxima noticia la app sigue actualizándose (si no, vuelta atrás según design.md) · **Verificar:** manual (psql de solo lectura por el túnel + confirmación del usuario) · **Est:** 0,5 SP
- [ ] 4. [specs] Anotar Est vs Real en `verification.md` (ambos idiomas), marcar la spec como cerrada y archivarla en `archive/YYYY-MM/` · **Verificar:** manual · **Est:** 0,25 SP

**Estimación total**: 3,75 SP
