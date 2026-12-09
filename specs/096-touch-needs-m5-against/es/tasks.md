# 096 — Un toque de zona solo cuenta con M5 en contra · Tareas

Cada tarea es un commit convencional. Orden de despliegue: solo backend.

- [x] 1. [backend] Rearmar solo con un toque con M5 en contra, más tests · **Verificar:** vitest + build + reproducción local del NZDCAD Darwinex 09-12-2026 (sin señal de las 05:30) · **Est:** 1 SP
- [ ] 2. [infra] Push de `master` (despliegue del backend) y validar en producción: el detalle de señales del NZDCAD Darwinex del 09-12-2026 ya no muestra la señal de las 05:30, y las siguientes señales en vivo solo se arman tras un toque con M5 en contra · **Verificar:** manual (validación del usuario) · **Est:** 0.25 SP
- [ ] 3. [specs] Anotar Est vs Real en `verification.md` (ambos idiomas), marcar la spec cerrada y archivarla en `archive/2026-12/` · **Verificar:** manual · **Est:** 0.25 SP

**Estimación total**: 1,5 SP
