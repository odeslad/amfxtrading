# Estrategias

> Documento de concepto, no una spec técnica. Origen de las specs listadas en *Specs candidatas*.

## Contexto
La watchlist (specs 073–076) y el engine (specs 077–087) siguen una sola lectura del mercado: una estrategia de day trading. Sus ajustes están repartidos y en parte duplicados: la watchlist guarda broker, From, Target y el filtro de pares en el dispositivo, mientras que cada cuenta del engine guarda en el servidor su propio From, Target, pares apagados, pausa y filtro de spread. El usuario quiere que toda esa sección se guarde como una **estrategia**, poder añadir más estrategias y, más adelante, una de swing trading con entrada, stop y medias distintas.

## Visión
- **Una estrategia es una lectura del mercado**: sus medias, su entrada y su stop los fija su tipo (código) y se muestran como leyenda en la watchlist y el engine.
- **Una estrategia por tipo**: hoy Day trading; Swing llegará después como un tipo nuevo con sus propias reglas.
- **Las variantes** de una estrategia son selecciones que nunca cambian la entrada ni el stop: pares (por broker, como los tiene hoy el engine), From y Target.
- **Los ajustes de la estrategia** son suyos y valen para todas sus variantes: en Day trading, la pausa (22:45–2:00) y el filtro de spread, editables como hoy.
- **La watchlist es el backtest del engine**: cuenta exactamente lo que el engine operaría.
- **La watchlist y el engine lo comparten todo**: el engine opera una estrategia + variante exactamente como la cuenta la watchlist; solo añade la ejecución: cuenta, riesgo, ahorro de spread, on/off.
- **Primero unificar**: la fase 1 convierte la sección actual de day trading en este modelo sin cambiar su comportamiento; Swing se diseña después.

## Cómo funciona
1. Desk muestra un selector de estrategia arriba; debajo, sus pestañas (Watchlist, Stats, Engine) y su leyenda.
2. Watchlist y Stats eligen una variante de la estrategia y muestran sus señales y resultados: lo que el engine haría con ella.
3. Cada cuenta del engine elige la estrategia + variante que opera, más sus ajustes de ejecución.
4. Editar una variante (pares, From, Target) cambia lo que cuenta la watchlist y lo que opera cada cuenta del engine en esa variante.

## Modelo
| Nivel | Contiene | Dónde |
|---|---|---|
| **Estrategia** (Day trading) | Medias, entrada y stop (código, leyenda) · pausa y filtro de spread (editables) | Código + servidor |
| **Variante** | Nombre · pares por broker · From · Target | Servidor, varias por estrategia |
| **Engine por cuenta** | Estrategia + variante · riesgo · ahorro de spread · on/off | Servidor |

**Migración**: cada cuenta del engine se convierte en una variante con su From, Target y pares actuales, asignada a ella; su pausa y su filtro de spread pasan a ser los ajustes de la estrategia (los valores de la cuenta en uso, DEMO). Los filtros de dispositivo de la watchlist (broker, From, Target, pares) dejan paso al selector de variante.

## Alcance por fases
- **Fase 1 — modelo de estrategias**: Day trading como única estrategia, variantes, ajustes de la estrategia, engine sobre variantes, selector y leyenda en Desk. Mismo comportamiento que hoy.
- **Fase 2 — Swing**: un tipo de estrategia nuevo con sus propias medias, entrada y stop (se explora en su propia ronda de épica).

## Specs candidatas
1. **[db + backend] Estrategias y variantes**: catálogo de estrategias en código (Day trading + leyenda), ajustes de la estrategia, tabla de variantes, cuentas del engine sobre una variante; migración desde los ajustes actuales del engine; API.
2. **[backend] Watchlist y Stats por variante**: señales y resultados calculados para los pares, From y Target de una variante; el engine lee su variante y los ajustes de la estrategia.
3. **[frontend] Desk por estrategia**: selector de estrategia y leyenda; selector y editor de variantes en Watchlist/Stats; las cuentas del engine eligen variante; se quitan los filtros de dispositivo.
4. **Estrategia Swing**: por explorar (entrada, stop, medias, salidas) antes de convertirse en specs.

## Preguntas abiertas
- Reglas de Swing: tendencia, entrada, stop, salidas, temporalidades (W1 ya disponible).
- Si los días guardados de la watchlist deben llevar la estrategia cuando exista Swing (hoy son solo de day trading).
- Si dos cuentas operan la misma variante, editarla mueve a las dos: ¿aceptable o confirmar antes de guardar?
