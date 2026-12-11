# HttpBridgeState — Documentación

**Versión:** 3.00  
**Archivo:** `ea/HttpBridgeState.mq4`  
**Rol:** Emisor continuo del estado de MT4 hacia el backend (precios, velas en formación, posiciones, historial, cuenta).

---

## Propósito

Este EA actúa como el **sistema de telemetría** del bridge. Transmite en tiempo real las cotizaciones y velas en formación de todos los símbolos configurados al backend Node.js, y periódicamente envía el estado completo (posiciones abiertas, historial, datos de cuenta y velas históricas).

---

## Arquitectura de comunicación

Usa **dos canales en paralelo**:

```
MT4 (OnTimer — cada 100ms)
      │
      │  JSON array via Named Pipe (push, async, no-blocking)
      ▼
\\.\pipe\mt4tick  ──────────────►  Backend Node.js (pipe server)
      │
      │  cada STATE_EVERY_S segundos (defecto 60s) una ronda:
      │  account.json y luego un fichero de velas por vuelta (spec 104)
      ▼
bridge/account.json                ──►  Backend Node.js (lee periódicamente)
bridge/history.json  (al arrancar y cuando cambia el historial)
bridge/candles_SYM_TF.json
```

### ¿Por qué dos canales?

- **Pipe** → datos que necesitan baja latencia: cotizaciones y velas en formación de todos los símbolos (cada 100ms)
- **Archivos** → datos que no necesitan tiempo real: cuenta, historial, velas históricas

---

## Rendimiento

| | v2.21 (anterior) | v3.0 (actual) |
|---|---|---|
| Símbolos soportados | 1 | N (configurable) |
| Frecuencia de tick | OnTick (50-100×/s en mercado activo) | OnTimer fijo 10×/s |
| Mensajes por pipe | 1 objeto JSON por envío | 1 array JSON con todos los símbolos |
| Escritura de estado | Cada 1s (posiciones/cuenta) + cada 30s (velas) | Cada 60s (todo junto) |
| Overhead por tick | Construye JSON en cada tick aunque no envíe | Solo construye en el timer |

**v3.0 es más eficiente** con múltiples símbolos: menos eventos, menos escrituras en pipe, intervalo de estado más largo. La construcción del JSON para N símbolos es despreciable (operación en memoria).

---

## Ciclo de vida

### 1. Inicio (`OnInit`)
1. Parsea el parámetro `SYMBOLS` y construye la lista interna de símbolos
2. Crea el evento Windows para I/O asíncrono (`CreateEventW`)
3. Registra un timer de **100ms** (`EventSetMillisecondTimer`)
4. Escribe las velas históricas iniciales: **N símbolos × 5 timeframes × hasta 5000 barras**

### 2. Cada 100ms (`OnTimer`)
1. Lee el bid y el ask de cada símbolo. La vela en curso de cada temporalidad la lleva el propio EA: la lee de MT4 una vez por segundo y, entre lecturas, estira el máximo y el mínimo con el bid y abre una vela nueva cuando la hora del servidor pasa su duración (spec 104, desde 3.19)
2. Construye un array JSON con la cotización completa de todos los símbolos
3. Envía el array por pipe al backend
4. Cada `STATE_EVERY_S` segundos empieza una ronda de ficheros: `account.json` y después un fichero de velas recientes por vuelta; `history.json` cuando cambia el historial
5. Si la vuelta ha tardado más de 300 ms, escribe `[STATE] Slow pass <ms> ms` en Expertos (como mucho una línea cada 10 s, con la peor)
6. Una vez por minuto escribe `[PACE] passes: N in M ms | gap max | pass avg | pass max | pipe write max | pipe fails` (v3.20): cuántas veces le llamó MT4, el mayor hueco entre llamadas y lo que tardaron las vueltas y las escrituras al pipe
7. Desde la 3.21 el ritmo lo marca el propio EA: el primer disparo del temporizador apaga el temporizador y entra en un bucle (vuelta, dormir lo que falte hasta 100 ms) hasta que MT4 lo pare (`IsStopped()`), porque MT4 se saltaba disparos durante segundos

### 3. Parada (`OnDeinit`)
- Cancela el timer
- Cierra el pipe y el event handle de Windows

---

## Parámetros de entrada (MT4 Inputs)

| Parámetro | Defecto | Descripción |
|-----------|---------|-------------|
| `BROKER_NAME` | `"ftmo"` | Identificador del broker, incluido en cada mensaje |
| `SYMBOLS` | `"EURUSD"` | Lista de símbolos separados por coma |
| `RECENT_BARS` | `100` | Barras a reescribir en cada actualización periódica de velas |
| `STATE_EVERY_S` | `60` | Segundos entre cada actualización de estado (posiciones, cuenta, historial, velas) |

**Ejemplo con múltiples símbolos:**
```
SYMBOLS = "EURUSD,XAUUSD,BTCUSD,GBPUSD,USDJPY,EURJPY,GBPJPY,AUDUSD,USDCAD,USDCHF"
```

Los símbolos deben estar presentes en el **Market Watch** de MT4 y tener historial cargado.

---

## Formato del mensaje de tick (pipe)

Enviado cada 100ms. Array JSON con un objeto por símbolo configurado:

```json
[
  {
    "symbol": "EURUSD",
    "bid": 1.08432,
    "ask": 1.08435,
    "time": 1718620800000,
    "broker_offset": 7200,
    "m5_time":  1718620500000,
    "m5_open":  1.08410,
    "m5_high":  1.08445,
    "m5_low":   1.08398,
    "m15_time": 1718619600000,
    "m15_open": 1.08380,
    "m15_high": 1.08450,
    "m15_low":  1.08370,
    "h1_time":  1718618400000,
    "h1_open":  1.08300,
    "h1_high":  1.08460,
    "h1_low":   1.08280,
    "h4_time":  1718604000000,
    "h4_open":  1.08150,
    "h4_high":  1.08470,
    "h4_low":   1.08100,
    "d1_time":  1718496000000,
    "d1_open":  1.07900,
    "d1_high":  1.08470,
    "d1_low":   1.07850
  },
  {
    "symbol": "XAUUSD",
    ...
  }
]
```

| Campo | Descripción |
|-------|-------------|
| `symbol` | Símbolo del instrumento |
| `bid` / `ask` | Cotización actual con 5 decimales |
| `time` | Timestamp UTC en milisegundos |
| `broker_offset` | Diferencia en segundos entre hora del broker y UTC |
| `{tf}_time` | Timestamp de apertura de la vela en formación (ms) |
| `{tf}_open/high/low` | OHLC parcial de la vela viva (sin `close` — la vela no ha cerrado); leído de MT4 cada segundo y estirado con el bid entre lecturas |

Los timeframes incluidos: **M5, M15, H1, H4, D1, W1** (W1 desde 3.18, spec 091).

---

## Datos escritos en archivos

Cada `STATE_EVERY_S` empieza una ronda: `account.json` en una vuelta y después un fichero de velas por vuelta (90 ficheros con 15 pares, unos 9 s), para que ninguna vuelta se alargue (spec 104). `history.json` se escribe al arrancar y cuando cambia el número de órdenes del historial. `positions.json` ya no se escribe desde la 3.19: las posiciones solo viajan por el pipe.

### `bridge/account.json`
```json
{
  "balance": 10000.00,
  "equity": 10045.32,
  "profit": 45.32,
  "margin": 120.50,
  "freeMargin": 9924.82,
  "leverage": 100,
  "currency": "USD",
  "name": "John Doe",
  "number": 1234567
}
```

### `bridge/history.json`
Últimas `HISTORY_MAX` operaciones cerradas (50 por defecto; `0` = sin límite). Con `HISTORY_FULL_ON_START = true` (por defecto) la **primera** escritura tras arrancar el EA exporta todo el historial visible en la pestaña *Account History* del terminal, para que el backend cargue el histórico completo; poner esa pestaña en *All History* antes de arrancar. Mismo formato que las posiciones del pipe más `closePrice` y `closeTime`.

Además de BUY (0) y SELL (1) se incluyen las **operaciones de balance** de MT4: `type` 6 (balance: depósitos, retiradas, ajustes) y 7 (crédito). En ellas `symbol` va vacío, `lots` y precios a `0`, `profit` lleva el importe con signo y `comment` la etiqueta del broker (p. ej. `Deposit`). El backend las guarda en `balance_operations`, no en `trades`.

### `bridge/candles_SYMBOL_TF.json`
Un archivo por símbolo y timeframe (ej. `candles_EURUSD_M15.json`):
```json
{
  "brokerOffset": 7200,
  "candles": [
    { "time": 1718619600, "open": 1.08380, "high": 1.08450, "low": 1.08370, "close": 1.08432 },
    ...
  ]
}
```

`time` en segundos Unix. El backend aplica `brokerOffset` para convertir a UTC.

---

## Gestión del pipe (Named Pipe)

### Conexión
- Intenta conectar al pipe `\\.\pipe\mt4tick` al necesitar enviar
- Si el backend no está corriendo → falla silenciosamente, reintenta en el siguiente ciclo de 100ms
- Reconexión forzada cada **30 segundos** para liberar handles obsoletos

### Escritura asíncrona (Overlapped I/O)
Para no bloquear MT4 durante la escritura:
1. Inicia `WriteFile` con `FILE_FLAG_OVERLAPPED` → retorna inmediatamente
2. Espera la señal del evento Windows con timeout de **8ms**
3. Si completa en < 8ms → éxito
4. Si supera 8ms → cancela con `CancelIo`

### Gestión de timeouts consecutivos

| Timeouts consecutivos | Acción |
|-----------------------|--------|
| 1–2 | Log de aviso, reintento en siguiente ciclo |
| 3 | Cierra el pipe y reconecta |

---

## Logs en terminal MT4

| Prefijo | Evento |
|---------|--------|
| `[STATE] HttpBridgeState v3.0 \| broker: ... symbols: ... symbol count: N` | Inicio del EA |
| `[STATE] Writing historical candles (N symbols × 5 timeframes × 5000 bars)...` | Inicio de escritura inicial |
| `[STATE] Candles written \| EURUSD M15 bars: 4999 offset: 7200s` | Confirmación por símbolo y timeframe |
| `[STATE] Init complete \| ready to stream ticks` | EA listo |
| `[PIPE] Connected \| broker: ...` | Pipe conectado al backend |
| `[PIPE] Disconnected \| broker: ...` | Pipe cerrado |
| `[PIPE] Connection failed \| broker: ...` | No se pudo conectar (backend offline) |
| `[PIPE] Periodic reconnect \| broker: ...` | Reconexión periódica cada 30s |
| `[PIPE] Write timeout #N \| broker: ...` | Timeout de escritura |
| `[PIPE] Dead after N timeouts — reconnecting` | Pipe declarado muerto, reconectando |
| `[STATE] Positions update \| open: N` | Cambio en número de posiciones abiertas |
| `[STATE] State updated \| positions: N` | Actualización periódica de estado |
| `[STATE] Refreshing candles (100 bars × 5 tf × N symbols)` | Actualización periódica de velas |
| `[STATE] ERROR: could not write file: ...` | Error al escribir un archivo |
| `[STATE] Stopped \| reason: N` | EA detenido |

---

## Dependencias

- **`kernel32.dll`** — para I/O asíncrono con Named Pipes (incluido en Windows)
- **Backend Node.js corriendo** — debe tener el servidor de pipe escuchando en `\\.\pipe\mt4tick`
- **Carpeta `bridge\`** — debe existir en `MQL4/Files/`
- **Símbolos en Market Watch** — todos los símbolos de `SYMBOLS` deben estar suscritos en MT4
- **Coordinación** con `HttpBridgeCommands.mq4` — ambos EAs adjuntos al mismo gráfico

---

## Notas de instalación

1. Copiar `HttpBridgeState.mq4` a `MQL4/Experts/`
2. Compilar en MetaEditor
3. Adjuntar al gráfico (el símbolo del gráfico es irrelevante — los datos se leen de `SYMBOLS`)
4. Configurar el parámetro `SYMBOLS` con todos los instrumentos deseados
5. Asegurarse de que todos los símbolos están en el Market Watch con historial disponible
6. Arrancar el backend Node.js **antes** de activar el EA para que el pipe conecte al inicio
