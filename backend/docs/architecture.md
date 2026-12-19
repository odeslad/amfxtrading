# Backend — Architecture

## Overview

The backend is one Node.js + TypeScript process (pm2 on the Windows VPS) that sits between the MT4 Expert Advisors and the frontend:

1. **Ingest** — one `PipeReader` and one `FileWatcher` per broker listed in `brokers.json`.
2. **Persist** — candles, trades, balance operations and daily balances in PostgreSQL (Prisma).
3. **Serve** — a cookie-authenticated HTTP API, a WebSocket that streams ticks, positions, account and alerts, and the command bridge back to the EA.

## Data flow

```
MT4 EA (one terminal per broker)
    │
    ├── Named Pipe \\.\pipe\mt4tick_<broker>   (backend is the SERVER, the EA connects)
    │       └── bridge/pipe-reader.ts — one JSON line per message:
    │               [ …ticks ]                   every 100 ms → store/ticks, WS 'ticks', alerts
    │               { "type": "positions", … }   every 1 s   → store/positions, WS 'positions', position colours, entry groups
    │               { "type": "account", … }     every 1 s   → store/accounts, WS 'account'
    │
    └── <bridgePath>/*.json (written by the EA every 60 s)
            └── bridge/file-watcher.ts — polls every 5 s, skips files whose mtime/size did not change (history/account also by content)
                    ├── candles_<SYM>_<TF>.json → services/candles.ts            → candles (closed bars only)
                    ├── history.json            → services/trades.ts             → trades
                    │                           → services/balance-operations.ts → balance_operations
                    └── account.json            → services/account.ts            → balances (one row per broker and UTC day)
                                                → WS 'account'
                (positions.json is also written by the EA but nobody reads it)

Frontend ──HTTP (JWT cookie)──▶ Express routes ──▶ PostgreSQL / in-memory stores
Frontend ◀──WebSocket /ws────── ws/ws.ts
Frontend ──POST /commands──▶ bridge/command-io.ts ──▶ <bridgePath>/command.json ──▶ EA
                                                   ◀── <bridgePath>/result.json, pending.json
Frontend ──POST /candle-sync──▶ bridge/sync-io.ts ──▶ <bridgePath>/sync-command.json ──▶ EA (HttpBridgeCommands 2.23+)
                                                   ◀── <bridgePath>/sync-status.json, sync/<SYM>_<TF>.json
                                                       └── bridge/sync-watcher.ts (every 1 s) → candles, candle_syncs, WS 'candle_sync'
```

Alerts run on the tick stream (`alerts/`): price alerts fire when the bid crosses the level between two ticks; cross alerts fire at candle close (detected by a change of `<tf>_time` in the tick) when the fast and slow averages are converging within the threshold; each side is an EMA or an SMA (`fastType`/`slowType`, default `ema`, spec 053). A fired alert is updated in the DB, broadcast over the WebSocket to its owner and sent as a Web Push notification.

Feature flags (`FEATURE_PIPE`, `FEATURE_WATCHER`, `FEATURE_ALERTS`, `FEATURE_WS_BROADCAST`, `FEATURE_SERVER_MONITOR`) switch each stage off with the literal value `false`; this is how a local backend runs against the production database without touching the bridges.

## Project structure

```
backend/
├── prisma/
│   ├── schema.prisma             # DB models
│   └── migrations/               # hand-written SQL, applied by `prisma migrate deploy`
├── scripts/
│   ├── deploy.ps1                # run on the VPS by the GitHub Actions deploy
│   ├── db-tunnel.ps1             # local port → VPS PostgreSQL over SSH
│   └── server-probe.ps1          # read-only snapshot of the server, run by the server monitor (spec 051)
├── src/
│   ├── index.ts                  # entry point: DB connect, WS server, one PipeReader + FileWatcher per broker
│   ├── app.ts                    # Express app: cors, json, cookies, routers, error handler
│   ├── config.ts                 # env vars, feature flags, brokers.json
│   ├── version.ts                # build number exposed by /health
│   ├── alerts/
│   │   ├── alert-evaluator.ts    # price alerts on every tick
│   │   ├── alert-store.ts        # armed price alerts cache
│   │   ├── ema-alert-evaluator.ts# EMA convergence alerts at candle close
│   │   ├── ema-alert-store.ts    # armed EMA alerts cache
│   │   ├── ema-notification-rules.ts     # pure cross / approach decision (spec 023, unit-tested)
│   │   ├── ema-notification-evaluator.ts # standing EMA notification rules at candle close
│   │   └── ema-notification-store.ts     # active rules cache, refreshed every minute
│   ├── bridge/
│   │   ├── pipe-reader.ts        # named-pipe server per broker, retries listen with backoff
│   │   ├── file-watcher.ts       # polls bridge/*.json, awaited handlers per file
│   │   ├── command-io.ts         # command.json / result.json / pending.json I/O and waits
│   │   ├── sync-io.ts            # sync-command.json writer (spec 049)
│   │   └── sync-watcher.ts       # follows sync-status.json and swaps a timeframe into candles (spec 049)
│   ├── db/
│   │   └── client.ts             # Prisma singleton (PRISMA_LOG=query logs queries)
│   ├── indicators/
│   │   ├── ema.ts                # EMA series
│   │   ├── ema-cross.ts          # EMA cross setups and their levels (ECC, EMA, EVL, MHL)
│   │   ├── pip-size.ts           # pip size per symbol
│   │   └── timeframe.ts          # timeframe → milliseconds
│   ├── middleware/
│   │   ├── asyncRoute.ts         # async handler wrapper
│   │   ├── errors.ts             # BadRequest & co, final error handler
│   │   ├── loginLimiter.ts       # in-memory login attempt limiter
│   │   ├── parse.ts              # query/body parsing helpers
│   │   └── requireAuth.ts        # JWT cookie → req.userId
│   ├── routes/                   # one router per path, see HTTP API
│   ├── book/                     # Libro de esquemas (spec 020): the operator's hand-kept backtest
│   │   ├── calc.ts               # pure arithmetic: pips, lots proposal, €, R, close-order balance chain, summaries, totals
│   │   └── repository.ts         # book tables access, chain recompute, preview
│   ├── services/
│   │   ├── account.ts            # daily balance upsert
│   │   ├── balance-operations.ts # deposits/withdrawals from history.json
│   │   ├── candles.ts            # closed candles createMany
│   │   ├── chunk.ts              # chunked createMany helper
│   │   ├── push.ts               # Web Push delivery (VAPID)
│   │   ├── server-monitor.ts     # CPU, memory, probe and minute samples for Settings › Server (spec 051)
│   │   ├── sizing.ts             # risk % → lots
│   │   ├── stats.ts / stats-core.ts # account statistics
│   │   └── trades.ts             # closed trades createMany
│   ├── store/                    # in-memory, per broker
│   │   ├── ticks.ts              # last bid/ask per symbol
│   │   ├── positions.ts          # open positions from the pipe
│   │   ├── accounts.ts           # balance/currency from the pipe
│   │   ├── liveness.ts           # pipe state, last tick, last sync → /health
│   │   ├── entry-groups.ts       # mirror entry groups (DB-backed cache, spec 062)
│   │   └── positionColors.ts     # user colours per ticket (DB-backed cache)
│   └── ws/
│       ├── ws.ts                 # WebSocket server on /ws
│       └── policy.ts             # allowed origins, heartbeat, backpressure thresholds
├── .env.example
├── package.json
└── tsconfig.json
```

## Environment variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | yes | — | PostgreSQL connection string |
| `JWT_SECRET` | yes | — | Signing secret of the session cookie |
| `BROKERS_FILE` | yes | — | Path to `brokers.json`: `[{ "name", "bridgePath" }]` (never committed) |
| `PORT` | no | `3000` | HTTP port |
| `COOKIE_DOMAIN` | no | `.amfxtrading.com` | Session cookie domain; `none` issues a host-only cookie for localhost |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | no | empty | Web Push keys; push is disabled when unset |
| `VAPID_SUBJECT` | no | `mailto:info@amfxtrading.com` | Web Push contact |
| `FEATURE_PIPE` / `FEATURE_WATCHER` / `FEATURE_ALERTS` / `FEATURE_WS_BROADCAST` | no | on | Only the literal value `false` disables a stage |
| `FEATURE_SERVER_MONITOR` | no | on | Settings › Server (spec 051); set `false` on a local backend, or it reports the developer's PC and writes its samples to the database it points at |
| `NOTEBOOK_DIR` | no | `backend/data/notebook` | Folder of the notebook screenshots (spec 065); on the VPS a folder outside the repo, since the deploy runs `git clean` |
| `PRISMA_LOG` | no | empty | `query` logs every SQL statement |

Copy `.env.example` to `.env` and fill in the values before starting.

## HTTP API

Every router except `/auth` and `/health` sits behind `requireAuth`: the JWT travels in the HttpOnly cookie `token`, issued by `POST /auth/login` for 7 days. Query and body parameters are validated; a bad request answers `400 { error }` and any other failure reaches the final error handler (`500`) without crashing the process.

| Path | Methods | Purpose |
|------|---------|---------|
| `/auth` | `POST /login`, `POST /logout`, `GET /me` | Session (bcrypt, login attempt limiter) |
| `/health` | `GET` | Liveness per broker, unauthenticated (below) |
| `/commands` | `POST` | Send an order to the EA (below) |
| `/trades` | `GET` | Closed trades (broker, symbol, from, to, limit, offset) |
| `/positions` | `GET /live`, `PATCH /color` | Open positions from the stores; colour per ticket |
| `/strategies` | `GET`, `PUT /:id/settings`, `POST|PUT|DELETE /:id/variants[/:variantId]` | Spec 092: strategy types in code (Day trading, with its legend), their settings (pause, spread filter) and their variants (name, From, Target, pairs off per broker); a variant an engine account trades cannot be deleted (409); every change sends `strategies` to all clients. `PUT /engine/accounts/:broker { on, variantId, riskPct, spreadSaving }` picks an account's variant; the engine reads account + variant + strategy settings together |
| `/split-layouts` | `GET`, `PUT` | Spec 063: the user's named split layouts (broker, pair and timeframe of each chart); `PUT { layouts }` replaces the whole list in a transaction (≤ 20, names unique, brokers from `brokers.json`, timeframes M5 · M15 · H1 · H4 · D1 · W1) and sends `split_layouts` to the user |
| `/backtest-sessions` | `GET`, `GET /:id`, `POST`, `PUT /:id`, `PATCH /:id`, `DELETE /:id` | Spec 110: the user's saved backtest sessions. The list comes without `data`; `POST { name, broker, symbol, instant, data }` creates (≤ 100 per user, name 1–60 characters and unique per user whatever its case → `409`), `PUT` replaces the session (the frontend's autosave), `PATCH { name }` renames. `data` is the frontend's session (setup, book with its undo log, drawings) and is only checked to be a book, and the broker is not checked against `brokers.json` (a session can be of a broker that is no longer connected); `closedCount` and `totalR` are computed from its closed trades. Another user's id answers `404`. The router has its own JSON parser of 2 MB (`413` beyond); the global parser of `app.ts` skips this path |
| `/entry-groups` | `GET`, `DELETE /members` | Spec 062: groups of entries placed with a mirror preset; `DELETE` takes `{ broker, ticket }` out of its group (`404` when not grouped) |
| `/balances` | `GET`, `PATCH /color` | Daily balance rows with the account colour (spec 055); set an account colour. The Day P&L no longer has a route: it comes with the WS `account` message (spec 068) |
| `/settings` | `GET`, `PUT` | EA mirror settings per broker, display settings and `visibility` (brokers and per-broker symbols hidden from the frontend; purely visual, spec 024); `display.quickOrders` (spec 054) is validated like New Trade (risk % and R need an SL, the preset must exist) |
| `/symbols` | `GET`, `GET /spread` | Symbols with a tick per broker; `/spread?broker=&symbol=` gives `{ spread }`, the average `ask − bid` of the last 10 minutes in price units from the ticks kept in `store/spreads` (one sum per minute and pair), or `null` without a tick in that time (`400` without broker or symbol; spec 109, the Backtest section). For a data provider (spec 112) it answers the spread of that pair on the first broker of `brokers.json` that has one |
| `/candles` | `GET` | Closed candles (`before` / `after` paging, up to 5 000) |
| `/broker-symbols` | `GET`, `PUT /:broker` | Spec 056: per broker, the tracked pairs it offers (`symbols-available.json`, crosses of AUD, EUR, NZD, USD, CAD, GBP, JPY) and the ones its EA streams (`config.json`); `PUT` rewrites `config.json` (`400` unknown pair or empty list, `409` a pair with open positions being turned off or the file not writable), broadcasts `broker_symbols` and syncs the history of the pairs turned on |
| `/candle-sync` | `GET`, `PUT /targets`, `POST` | Settings › Data (spec 049): candles per broker and timeframe, their targets (100 … 50 000, default 10 000) and the manual sync (below) |
| `/ma-templates` | `GET`, `POST`, `PUT /:id`, `PUT /:id/default`, `DELETE /:id`, `PUT /assignments` | Moving average templates (spec 052, below) |
| `/drawings` | `GET`, `PUT` | Chart drawings per user, broker, symbol, timeframe |
| `/alerts` | `GET`, `POST`, `PUT /:id`, `DELETE /:id` | Price alerts |
| `/ema-alerts` | `GET`, `POST`, `PUT /:id`, `DELETE /:id` | Moving average convergence alerts (EMA or SMA per side, spec 053) |
| `/ema-notifications` | `GET`, `POST`, `PUT /:id`, `DELETE /:id` | Standing EMA cross notification rules (symbols list or all, cross / approach, direction, repeat every N min, end time); `GET` adds `state` and `lastFired` |
| `/setup-levels` | `GET` | Levels of the last moving average cross setup of a symbol (`fastType`/`slowType`, default `ema`) |
| `/push` | `GET /vapid`, `GET /`, `POST /subscribe`, `POST /unsubscribe`, `DELETE /:id` | Web Push subscriptions; `GET /` lists the user's devices (label from the user agent, endpoint hash, since, last push) |
| `/stats` | `GET` | Account statistics per broker and period |
| `/server` | `GET`, `GET /history?range=24h\|7d` | Settings › Server (spec 051): the server's figures, services, terminals and crashes; CPU and memory history (below) |
| `/notebook` | `GET /notes?from&to`, `GET` / `PUT /notes/:day`, `GET /trades?day|from&to&q`, `POST /notes/:day/screenshots`, `GET` / `DELETE /screenshots/:id` | Spec 065: the user's daily notebook (below) |
| `/book` | `GET /schemes?year&page&pageSize`, `POST /schemes`, `GET /schemes/:id`, `PUT /schemes/:id`, `DELETE /schemes/:id`, `POST /trades`, `PUT /trades/:id`, `DELETE /trades/:id`, `POST /preview` | Libro de esquemas: the operator's book of EURUSD schemes and operations (see below) |

### `GET /health`
Unauthenticated, always `200` (the deploy and startup scripts only check the status code). Lists every configured broker with its liveness:

```json
{
  "status": "ok" | "degraded",
  "uptimeS": 5121,
  "brokers": [
    { "name": "darwinex", "pipe": "connected", "lastTickAt": "2026-10-02T08:14:03.120Z",
      "lastSyncAt": "2026-10-02T08:13:50.002Z", "tickAgeS": 1, "syncAgeS": 14 }
  ]
}
```

- `pipe`: `listening` (pipe open, EA not connected) · `connected` · `error` (listen failed, retried with backoff 1 s → 30 s) · `disabled` (`FEATURE_PIPE=false`).
- `lastTickAt` / `tickAgeS`: last message of any kind on the pipe. `lastSyncAt` / `syncAgeS`: last completed poll of the file watcher.
- `status` is `degraded` when any enabled broker is not `connected` or has no tick in the last 5 minutes (so it reads `degraded` over the weekend).

### `POST /commands`
Sends a trading command to the EA by writing `command.json` to the bridge folder (written as `command.tmp` and renamed, so the EA never reads a partial file). Answers `202 { status: "pending", id }`; the outcome arrives over the WebSocket as `command_result`:

- The backend polls `result.json` for 10 s; while the EA's `pending.json` carries the same `id` the wait extends up to 30 s.
- On expiry, if `command.json` is still there (the EA never read it) the backend removes it and broadcasts `{ id, status: "cancelled", error: "EA not running — order cancelled" }`: the order cannot execute later. Otherwise it broadcasts `{ id, status: "timeout", error: "No response from EA" }` and keeps watching 60 s more; a result that still arrives is broadcast with its real `status`/`ticket`/`error` plus `late: true` and logged as `[CMD:<broker>] late result id=…`.
- `error` carries the EA's `message` when present: `EA error: ticket not found (code 130)`.
- A `result.json` left over from an earlier command is removed and logged before the next command is written.
- Optional `groupId` (same pattern as `id`, opening actions only; `400` on `close`/`modify`): the commands of one mirror send share it, and each `ok` result with a ticket, a late one too, adds `(broker, ticket)` to that entry group (spec 062, below).

**Request body:**
```json
{
  "id": "cmd-abc123",
  "action": "buy",
  "symbol": "EURUSD",
  "lots": 0.10,
  "sl": 1.08500,
  "tp": 1.09500,
  "price": 0,
  "magic": 42
}
```

**Responses:**

| Status | Meaning |
|--------|---------|
| `202 Accepted` | Command written, EA will pick it up within 1s |
| `400 Bad Request` | Missing `action` or `id` |
| `409 Conflict` | A command is already pending (previous not yet processed) |
| `500 Internal Server Error` | Failed to write to bridge folder |

`action` is one of `buy`, `sell`, `buylimit`, `selllimit`, `buystop`, `sellstop`, `close`, `modify`. With `lotsMode: "risk_pct"` the backend sizes the order from the stop distance (`services/sizing.ts`, forex pairs only) and refuses with `400`/`503` when it cannot. `modify` takes `ticket`, `sl`, `tp` and an optional `price`: the backend forwards it as is and the EA (2.22+) moves a **pending order** to that price, while a market position keeps its open price whatever the command carries.

## WebSocket

### `/ws`

The upgrade is accepted only for an allowed `Origin` (`https://amfxtrading.com` or `*.amfxtrading.com`) and a valid session cookie; anything else gets a plain HTTP `403`/`401`. Clients are pinged every 30 s and terminated when they miss a whole interval; a client whose send buffer grows past 1 MiB stops receiving until it drains, past 8 MiB it is terminated.

Every message is `{ "type", … }` with `broker` at the root (never per item):

| `type` | Payload | Source |
|--------|---------|--------|
| `ticks` | `{ broker, ticks: [ …tick ] }` | pipe, every 100 ms, only when `FEATURE_WS_BROADCAST` is on, and only the pairs the client subscribed to (below) |
| `positions` | `{ broker, currency, brokerOffset, positions: [ …open positions with current bid/ask and colour ] }` | pipe, every 1 s |
| `account` | `{ broker, account, dayPnl }` | pipe every 1 s, and `account.json` when its content changes. `dayPnl` (spec 068) is the equity minus the equity stored at the start of the trading day (23:00 Europe/Madrid, `account_day_starts`) minus the balance operations since; a broker without a start for the day takes its first pipe reading; `null` while the pipe is not live or the value is not ready. The account is the broker name plus the `number` of the message (spec 111): another number under the same name has its own starts, so its figures begin at 0 |
| `trades_updated` | `{ broker }` | the watcher synced a changed `history.json` (spec 030): History and Stats refetch |
| `candle` | `{ broker, symbol, timeframe, time, open, high, low, close }` | a candle closed on the tick stream (`<tf>_time` changed, spec 025): stored at once unless the EA's file already wrote it, `time` in seconds |
| `command_result` | `{ id, status, ticket?, error?, late? }` | command bridge |
| `entry_groups` | `{ groups: [{ id, color, members: [{ broker, ticket }] }] }` | every entry group, sent whole on each change (spec 062) |
| `split_layouts` | `{}` | the user's split layouts changed; their clients reload `/split-layouts` (spec 063) |
| `ma_templates` | `{}` | the user's moving average templates or assignments changed; their clients reload `/ma-templates` (spec 052) |
| `candle_sync` | `{ broker, timeframe, state, detail, candleCount, lastSyncAt, done?, total? }` | sync watcher: progress and result of a manual candle sync (spec 049) |
| `alert` | `{ broker, symbol, price, direction }` | price alert, only to its owner |
| `ema_alert` | `{ broker, symbol, timeframe, direction }` | EMA alert, only to its owner |
| `ema_notification` | `{ notificationId, broker, symbol, timeframe, kind, direction, gapPips, emaFast, emaSlow, note }` | A standing EMA notification rule fired (spec 023), only to its owner |

**Tick subscription (spec 041).** A client receives no `ticks` until it sends the only inbound message, `{ "type": "subscribe", "ticks": [ { "broker", "symbol" }, … ] }` (at most 16 pairs, names up to 64 characters, frame up to 4 KiB). Each frame replaces the whole set and an empty list stops the ticks; an invalid frame is ignored and the previous set kept. Every batch is filtered per client and skipped when nothing matches, so a client only pays for the charts it has open (the frontend re-sends its set on every reconnect). Every other message type is delivered regardless of the subscription, except `swing_open` (spec 100): the frame takes an optional `"swing": true` and only those clients receive the open swing trades (`{ trades }`, each with its R and MFE at the last bid), worked out every second from memory and sent only when an R moves by 0.01 or the trades change; a frame without the field stops them, and a non-boolean value makes the frame invalid. `swing_trades_updated` (no payload) goes to every client after an H1 rebuild that changed a pair's closed swing trades and at the end of a swing recompute. `scripts/ws-measure.ts` connects as a client and reports the bytes received per type, with or without a subscription.

A tick carries `symbol`, `bid`, `ask`, `time`, `broker_offset` and the open/high/low/time of the current M5, M15, H1, H4, D1 and W1 candles (W1 from State EA 3.18, spec 091; ticks without it are skipped for W1), so the frontend builds the live candle itself; only closed candles are persisted. When a tick's `<tf>_time` advances, the previous bar (its OHLC from the last tick, close = that tick's bid) is upserted into `candles` without overwriting a row the EA already wrote, and broadcast as `candle`; the EA's `candles_<SYM>_<TF>.json` keeps authority because the watcher upserts the file's last two closed bars with their values.

## Candle history sync (spec 049)

The old `candles` table had damaged pages (a full read or `pg_dump` failed). Migration `20261118000000_candle_sync` set it aside as `candles_legacy` and started a new, empty `candles`; once every broker with an EA was synced, migration `20261118100000_drop_candles_legacy` dropped it (a broker never synced, like solidary isa, starts empty). Every reader and writer uses `candles`.

Spec 056: turning pairs on (`PUT /broker-symbols/:broker`) starts `syncNewSymbols`: the broker's rows show `queued` · "waiting for the EA to stream it" until every new pair has a tick (2 min, else `error`), wait for any sync in progress, then `sync-command.json` carries every Data timeframe and `symbols`, so the EA syncs only those pairs. Candles at time 0 (MT4 before a new pair's history loads) are dropped by the file watcher, the tick closes and the sync.

`POST /candle-sync { broker, timeframes }` answers `404` for an unknown broker, `503` when its pipe is not connected, `409` while it has a sync queued or running; otherwise the rows go `queued` with a new `requestId` and `sync-command.json` (`{ id, timeframes: [{ tf, target }] }`, temp + rename) is written, `202`. The commands EA (2.23+) works one symbol × timeframe per 1 s tick after any order: a symbol short of history is shown on a temporary chart sent to its beginning with the Home key (`PostMessageW`, needs *Allow DLL imports*), then the newest `target` closed bars go to `sync/<SYM>_<TF>.json`; it writes progress to `sync-status.json` (`running` / `complete` / `finished` / `error`) and waits on `complete` until the backend has taken the files. On `complete` the sync watcher, in one transaction, deletes the delivered symbols of that timeframe from `candles` (spec 056: other symbols, such as pairs turned off or not part of a one-pair sync, keep theirs), inserts the files and sets `done`, `candleCount` (the fewest candles of any symbol), `detail` and `lastSyncAt`; then the files are deleted. Any failure rolls back and leaves the previous history; 5 minutes without a status change turns a queued or running sync into `error` and withdraws the command.

## Server monitor (spec 051)

The backend reports on the machine it runs on. `services/server-monitor.ts` reads CPU (deltas of `os.cpus()`) and memory every 15 s, runs `scripts/server-probe.ps1` every 60 s (page file, C: disk, the services `postgresql-x64-17` / `nginx` / `Cloudflared` / `sshd`, each broker's `terminal.exe` resolved like `infra/scripts/startup.ps1`, last boot) and with `-Events` every 10 min (System event 41 of the last 30 days — a bugcheck code, or 0 for an unexpected shutdown — and the pm2 restart count). A failed probe keeps the previous figures. Once a minute one row goes to `server_samples` with the average CPU of the minute; rows older than 7 days are deleted daily. `GET /server` joins that snapshot with `store/liveness` (pipe state and tick age per broker) and answers `503` when `FEATURE_SERVER_MONITOR=false`; `GET /server/history` returns the minute rows for `24h` and 10-minute averages (`date_bin` in SQL) for `7d`. The probe costs about 0.5 s of one core a minute (1.2 s with events).

## Moving average templates (spec 052)

The chart draws the moving averages (EMA or SMA) of a template. A template (`ma_templates`) is a named list `[{ id, type: 'ema'|'sma', period, color, style, width }]`; each user has exactly one default (kept by `PUT /ma-templates/:id/default` in a transaction; `GET` creates an empty one when missing) and it cannot be deleted (`409`). `ma_template_brokers` assigns a template to a broker on every timeframe (`timeframe ''`) or on one; a chart uses broker + timeframe, then broker, then the default. Deleting a template cascades its assignments, so those brokers fall back. Validation: period a whole number ≥ 1 with no upper limit, colour `#rrggbb`, style solid/dashed/dotted, width 1–3. Every write sends `ma_templates` over the WebSocket to the user's clients. Templates are edited in Settings › Display; the chart's indicators button chooses a broker's template (optionally only for its timeframe) and hides averages per device (`localStorage`). The SMA is computed in the frontend like the EMA, including the live candle. Cross alerts, notifications, the cross trades overlay and setup levels choose EMA or SMA per side (`fastType`/`slowType`, default `ema`; `indicators/moving-average.ts`, spec 053); tables and routes keep their `ema_*` names.

## Entry groups (spec 062)

The entries of one mirror send (New Trade in mirror mode, or a quick order with a mirror preset) form a group. `store/entry-groups.ts` keeps the groups in memory, loads them at startup and writes every change to `entry_groups` / `entry_group_members` in order. A group gets its colour on its second member: the first colour of the palette (`#f5a623 #3a7bd5 #c77dff #2ec4b6 #ff6fa8 #e8e8e8`) not used by another group, else the least used. On every `positions` message whose open entries changed (ticket and type), the members that are no longer open leave their group, and a group with no member left is deleted; the frontend hides the star of a group with fewer than two open members. An empty list counts only after it lasts 5 s, since an EA that reconnects reports no positions for a moment. A group never mixes positions and pending orders: a pending order keeps its ticket when it fills, and the positions of a group of orders move to the sibling group `<id>_f` while orders remain pending beside them or once `<id>_f` exists, so later fills join it. A group placed at market is never split, and an entry whose broker has not reported since a restart stays where it is. Every change broadcasts `entry_groups`. Propagation is done by the frontend: an edit, close or cancel of a grouped entry sends the same command, with the same price, to every open member.

## Daily notebook (specs 065 and 066)

One note per user and day (`notebook_notes`, unique `(userId, day)`, `day` a `DATE`): Markdown text (≤ 20 000 characters, written in the rich text editor), linked closed trades (`notebook_note_trades`, ≤ 50, each ticket must exist) and screenshots (`notebook_screenshots`). `GET /notes?from&to` (≤ 62 days) gives the calendar summaries (the whole text and counts; the frontend formats it); `PUT /notes/:day` upserts text and replaces the links, and answers `204` when the note is left empty (no text, trades or screenshots) and is deleted. `GET /trades` lists the trades opened or closed on a day or a range (≤ 31 days, ≤ 200 rows, `q` filters broker or symbol). Screenshots: `multer` writes the upload to `<NOTEBOOK_DIR>/tmp` (10 MB, one file, `413` over the limit), the type is checked by its bytes (PNG, JPEG, WebP), the row is written and then the file renamed to `<uuid>.<ext>`; a failure removes the temp file and startup empties `tmp/`. They are served only through `GET /screenshots/:id` (owner checked through the note, `Cache-Control: private, immutable`); deleting one removes the row, the note when left empty, then the file.

## Libro de esquemas (book)

`src/book/` keeps the operator's hand-made backtest of the EURUSD H1 scheme system (454 schemes and 878 operations from 2015, imported once from `data/esquemas y operaciones EURUSD.html` with `npx tsx --env-file=.env scripts/import-book.ts "<path>"`, idempotent). It is informational and has no link to brokers, positions or trades. `book_schemes` holds number, start, end, result (`auto` by default, or a hand-typed `T1` / `T2` / `T3` / `RE` / `Pierde` / `Empate`) and note; `book_trades` the operations (ticket, slot, direction, lots, entry, SL, open / close time, close price, note) with their computed €, R and balance after. `calc.ts` reproduces the document's arithmetic: the account starts at 10 000; € = lots × pips × 10; the balance chains in **close order**; R = € ÷ 1 % of the balance before the close; the lots the app proposes are 1 % of the latest balance ÷ (SL pips × 10), but the operator's lots are kept and editable; an operation without close is open (lots only). `recomputeAll` rewrites €, R and balances after any write. A scheme's summary (trades line, tickets, net € and R) and the effective result (`Pendiente` while `auto` and no end / no operations / an open one; else derived: draw inside ±0.5 R, the last operation with R ≥ 1.5, else `Pierde`) and the totals of a selection are computed on read. Routes under `/book`: paginated schemes by year with totals and years, scheme and trade CRUD, and `POST /preview` for the figures a trade body would get.

## Watchlist stored days and the engine's list (specs 076, 097 and 102)

Every closed day is replayed once and its signals stored (`watchlist_days`, `watchlist_day_signals`). A stored day holds the signals of every pair with M5 candles that day, also those of a pair that left the list before the close because its H1 trend turned; the last signal of a pair is followed to the end of the day, so its stop still counts (`getSignalsOfDay` in `watchlist/watchlist.ts`). The list of a past day shown on screen (`getWatchlistOfDay`) keeps only the pairs still in it at the close. Each day records the key it was computed with: the EMA periods plus a version of the stored rules (`50/200·20/50·20/50 #2`); at start, any day with another key makes every stored day be replayed and replaced in one transaction, with progress by WebSocket. So a change of periods, or of `RULES_VERSION` in `watchlist/watchlist-store.ts`, rewrites the whole history.

`GET /engine/stats` returns only the engine's closed trades (R over the signal's risk, money). The "list" figures of Engine Stats are computed by the frontend from `GET /watchlist/stats`, with the same functions as the Watchlist stats, for each account's broker under the variant it trades: they are the watchlist's result, not the result of the same trades.

## Data providers of Backtest (spec 112)

A data provider is a broker name that exists only as candles, for Backtest to replay years the real brokers do not have. Today there is one, `forextester` (`src/services/data-providers.ts`): the EURUSD history exported from Forex Tester, from January 2015. It has no terminal, account, pipe or bridge folder and is not in `brokers.json`, so `/health`, `/balances`, Settings › Data and the WebSocket never mention it; the frontend adds it to the broker selector of Backtest only when `GET /symbols?broker=forextester` answers pairs.

Its candles are loaded by hand with `npx tsx --env-file=.env scripts/load-forextester.ts [folder] [--dry-run]` (default folder `data/forextester/five`, ignored by git) against the database through `scripts/db-tunnel.ps1`. The script reads `<pair>_5m.csv`, `<pair>_15m.csv` and `<pair>_1h.csv` (GMT), moves each time to the brokers' stored clock (`services/forextester.ts`: GMT + 3 h while New York is on daylight time, + 2 h otherwise), builds H4, D1 and W1 from H1 with the brokers' cut (no weekend candle, W1 stored on the Sunday before its Monday) and replaces the provider's candles of the pair in one transaction. Everything is read and checked before the first write; a bad line stops it with file and line number.

**Rule:** any code that lists brokers, pairs or days from `candles` must leave the data providers out. Today that is `swingPairs()`, `replayPairsOfDay()` and `candleDaysSince()` of the watchlist store; the candles of real brokers still come only from MT4.

## Database

Managed with **Prisma**; see `prisma/schema.prisma`. Migrations are hand-written SQL under `prisma/migrations/` and applied by `prisma migrate deploy` during the deploy.

| Table | Written by | Pattern |
|-------|------------|---------|
| `candles` | file watcher, sync watcher | `createMany({ skipDuplicates })` of closed bars; PK `(broker, symbol, timeframe, time)`; `time` is the bar open in broker time stored as UTC |
| `server_samples` | server monitor | one row per minute: `cpu`, `memUsedMb`, `memTotalMb`, `pageFileMb`, `terminals`; kept 7 days (spec 051) |
| `candle_syncs` | `/candle-sync`, sync watcher | one row per broker and timeframe: `target`, `candleCount`, `lastSyncAt`, `state`, `detail`, `requestId` (spec 049) |
| `trades` | file watcher | `createMany({ skipDuplicates })` by ticket, never updated; indexes `(broker, closeTime)`, `(closeTime)`, `(broker, symbol)` |
| `balance_operations` | file watcher | deposits/withdrawals from `history.json`, `createMany({ skipDuplicates })` by ticket |
| `account_day_starts` | `store/day-pnl.ts` | one row per broker, account `number` and trading day (`day` = Madrid date it ends on): first pipe `equity` at or after 23:00 Madrid, `takenAt`, and `operations`, the sum of the balance operations of the previous 48 h, so later deposits are told apart without comparing times; never overwritten (spec 068), except the first start an account ever stores, whose `operations` takes the operations stored in its first 2 minutes so the opening deposit is not counted as a deposit (spec 111) |
| `balances` | file watcher | one `upsert` per broker and UTC `day`, `timestamp` refreshed on every poll |
| `mirror_presets` | `/settings` | Named mirror presets, per-broker config as JSON (spec 033) |
| `settings_display` | `/settings` | display settings (single row) plus `hiddenBrokers` (visibility, spec 024) and `hiddenSymbols` (unused since spec 056, which turned those symbols off in each `config.json`; kept until a later clean-up) and `quickOrders` (JSON or null: size lots / risk %, SL pips, TP pips or R, optional mirror preset; the chart menu's quick orders, spec 054) |
| `account_colors` | `/balances` | colour per broker account (Journal › Accounts, spec 055), unrelated to position colours; `GET /balances` adds `color`, `PATCH /balances/color` sets it (empty clears) |
| `position_colors` | `/positions/color` | colour per broker and ticket |
| `entry_groups`, `entry_group_members` | `/commands` results, `positions` messages, `/entry-groups` | spec 062: a group (`id` = the frontend `groupId`, or `<groupId>_f` for its filled orders; `color` empty until the 2nd member) and its `(broker, ticket)` members, unique per entry, cascading with the group |
| `users` | — | created out of band; bcrypt password hash |
| `price_alerts`, `ema_cross_alerts` | `/alerts`, `/ema-alerts`, evaluators | per user; `triggeredAt` set when fired |
| `push_subscriptions` | `/push` | Web Push endpoints per user, with `userAgent` and `lastPushAt` |
| `ema_notifications`, `ema_notification_events` | `/ema-notifications`, `ema-notification-evaluator` | standing rules (never self-disabled) and every fire: symbol, kind, direction, candle, time |
| `drawings` | `/drawings` | chart drawings JSON per user, broker, symbol, timeframe |
| `ma_templates` | `/ma-templates` | moving average templates per user: `name`, `isDefault` (one per user), `averages` JSON (spec 052) |
| `split_layouts` | `/split-layouts` | split layouts per user: `name` (unique per user), `position`, `left`/`right` `Broker`, `Symbol`, `Timeframe` (spec 063) |
| `backtest_sessions` | `/backtest-sessions` | saved backtest sessions per user: `name` (unique per user), `broker`, `symbol`, `instant` (seconds), `closedCount`, `totalR`, `data` (JSON: the whole session) (spec 110) |
| `notebook_notes`, `notebook_note_trades`, `notebook_screenshots` | `/notebook` | spec 065: one note per user and day; links `(noteId, ticket)` cascade with the note and the trade; screenshot rows name a file in `NOTEBOOK_DIR` |
| `ma_template_brokers` | `/ma-templates/assignments` | template per broker, key `(userId, broker, timeframe)`, `timeframe ''` = every timeframe; cascades with its template (spec 052) |

### Common commands

```bash
npm run db:migrate    # prisma migrate deploy
npm run db:generate   # prisma generate
npm run db:studio     # prisma studio
```

## Running locally

```bash
npm install
npx prisma generate
npm run dev           # tsx watch src/index.ts
```

Against the production database: open the tunnel (`scripts/db-tunnel.ps1`), point `DATABASE_URL` at it and start with `FEATURE_PIPE=false FEATURE_WATCHER=false FEATURE_ALERTS=false FEATURE_SERVER_MONITOR=false` so the local process neither opens pipes nor writes to the DB. To look at Settings › Server locally, proxy Vite to the production API instead (`VITE_API_BASE=/__api`, `DEV_API_TARGET=https://api.amfxtrading.com`).

Checks: `npm run lint`, `npm run typecheck`, `npm test` (Vitest, pure modules), `npm run build` (tsc → `dist/`).

## Deploy

Push to `master` touching `backend/**` → GitHub Actions (`.github/workflows/deploy-backend.yml`) runs the checks, then copies `scripts/deploy.ps1` to the VPS over the Cloudflare tunnel and runs it: `git reset/clean/pull` → `pm2 delete` → free port 3000 → `npm install` → `prisma generate` → `prisma migrate deploy` → `tsc` into `dist.next` → swap `dist` → `pm2 start` → `GET /health` → `pm2 save`. If any step after the build fails, the previous `dist` is restored and pm2 restarted on it; a failed migration stops the deploy before `dist` is touched.
