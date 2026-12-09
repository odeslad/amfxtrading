# 096 — Un toque de zona solo cuenta con M5 en contra · Diseño

## Enfoque
`stepEntry` en `backend/src/watchlist/watchlist-rules.ts` rearma un par con cualquier toque:

```ts
if (next && touched) next = { ...next, armed: true };
```

El rearme pasa a exigir además que las EMAs de M5, al cierre de la vela que toca, vayan en contra de la dirección de la entrada:

```ts
if (next && touched && against(next.direction, m5.fNow, m5.sNow)) next = { ...next, armed: true };
```

- **La entrada** ya exige M5 en contra, así que se queda como está. En una vela cerrada mira las EMAs anteriores a esa vela (`fPrev`/`sPrev`); entre cierres (`liveEntry`), los últimos valores cerrados. En los dos casos mira M5 antes de que el precio llegue a la zona, que es lo que significa "M5 en contra" al entrar.
- **Todos los consumidores** pasan por `replayDay`: la watchlist en vivo (`rebuild` en cada cierre de M5), el detalle de señales, los días guardados (`storeDay`) y el motor (`PairSignals` del rebuild). El cambio les llega a todos y no hace falta tocar nada más.
- **Los días ya guardados** conservan las señales de la regla antigua hasta el recálculo de la spec 097.

## Archivos
- `backend/src/watchlist/watchlist-rules.ts`: la condición del rearme.
- `backend/src/watchlist/watchlist-rules.test.ts`: dos casos. Un toque con M5 a favor no rearma; uno con M5 en contra sí.

## Verificación
vitest más `npm run build`. Una reproducción local del NZDCAD de Darwinex del 09-12-2026 con las velas de producción, por el túnel de la BD, ya no debe dar la señal de las 05:30.

## Riesgos
- Menos señales. Es lo que se busca, pero el motor operará menos desde el despliegue.
- Las stats mezclan las dos reglas hasta que la 097 recalcule los días guardados.
