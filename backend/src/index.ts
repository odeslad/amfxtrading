import 'dotenv/config';
import http from 'http';
import app from './app';
import { config } from './config';
import { db } from './db/client';
import { PipeReader } from './bridge/pipe-reader';
import { FileWatcher, type BridgeTrade } from './bridge/file-watcher';
import { createWss } from './ws/ws';
import { upsertCandles } from './services/candles';
import { SyncWatcher } from './bridge/sync-watcher';
import { createCandleCloseState, persistClosedCandle, trackCandleCloses } from './services/candle-close';
import { syncTrades } from './services/trades';
import { syncBalanceOperations, BALANCE_OPERATION_TYPES } from './services/balance-operations';
import { saveDailyBalances } from './services/account';
import { setPositions } from './store/positions';
import { setTick } from './store/ticks';
import { recordSpread } from './store/spreads';
import { setAccount } from './store/accounts';
import { syncColors } from './store/positionColors';
import { entryGroups } from './store/entry-groups';
import { register, isPipeLive, pipeStateOf } from './store/liveness';
import { dayPnl, type PnlValues } from './store/day-pnl';
import { setBroadcaster } from './routes/commands';
import { evaluateAlerts, setAlertBroadcaster } from './alerts/alert-evaluator';
import { refreshAlerts } from './alerts/alert-store';
import { evaluateEmaAlerts, setEmaAlertBroadcaster } from './alerts/ema-alert-evaluator';
import { refreshEmaAlerts } from './alerts/ema-alert-store';
import { evaluateEmaNotifications, setEmaNotificationBroadcaster } from './alerts/ema-notification-evaluator';
import { refreshEmaNotifications, startEmaNotificationRefresh } from './alerts/ema-notification-store';
import { startServerMonitor } from './services/server-monitor';
import { prepareNotebookDir } from './services/notebook-files';
import { setMaTemplatesBroadcaster } from './routes/ma-templates';
import { setSplitLayoutsBroadcaster } from './routes/split-layouts';
import { setStrategiesBroadcaster, setSwingRecompute } from './routes/strategies';
import { evaluateSwing, startSwingLive } from './swing/swing';
import { onSwingRecomputeChange, recomputeSwing, startSwingStore } from './swing/swing-store';
import { setBrokerSymbolsBroadcaster, setSymbolsTurnedOnHandler } from './routes/broker-symbols';
import { setCandleSyncBroadcaster, syncNewSymbols } from './routes/candle-sync';
import { startHiddenSymbolsRollout } from './services/hidden-symbols-rollout';
import { evaluateWatchlist, onPairSignals, startWatchlistBroadcast } from './watchlist/watchlist';
import { evaluateEngineTicks, loadEngineEntries, onEngineSignals, syncEnginePositions } from './engine/engine';
import { onEngineEvent, startEngineEventsPruning } from './engine/engine-events';
import { onRecomputeChange, startWatchlistStore } from './watchlist/watchlist-store';
import { loadPeriods, periodsKey } from './watchlist/periods';
import { ensureSwing } from './strategies/store';

type Wss = ReturnType<typeof createWss>;

function startBroker(brokerName: string, bridgePath: string, wss: Wss) {
  const { features } = config;
  register(brokerName, { pipe: features.pipe, watcher: features.watcher });
  const pipe = features.pipe ? new PipeReader(brokerName) : null;
  const watcher = features.watcher ? new FileWatcher(brokerName, bridgePath) : null;

  let currency = '';
  let brokerOffset = 0;
  // Only a live pipe gets a Day P&L, so a broker whose EA is gone turns inactive; only the pipe
  // may start a day, since account.json can be up to a minute old (spec 068).
  const dayPnlNow = (account: { number: number; equity: number }, fromPipe: boolean): PnlValues => {
    if (!isPipeLive(pipeStateOf(brokerName) ?? 'connected')) return { day: null, week: null, month: null };
    return fromPipe
      ? dayPnl.update(brokerName, account.number, account.equity)
      : dayPnl.peek(brokerName, account.number, account.equity);
  };
  const candleCloses = createCandleCloseState();

  pipe?.on('ticks', (batch) => {
    if (batch.length > 0) brokerOffset = batch[0].broker_offset ?? brokerOffset;
    for (const tick of batch) {
      setTick(brokerName, tick.symbol, tick.bid, tick.ask);
      recordSpread(brokerName, tick.symbol, tick.bid, tick.ask);
    }
    if (features.wsBroadcast) wss.broadcastTicks(brokerName, batch);
    // A closed candle is stored and announced at the rollover, a poll before the EA's file (spec 025).
    for (const candle of trackCandleCloses(candleCloses, brokerName, batch)) {
      persistClosedCandle(brokerName, candle)
        .then(() => { if (features.wsBroadcast) wss.broadcastCandle(brokerName, { ...candle, time: candle.time / 1000 }); })
        .catch((err: unknown) => {
          console.error(`[CANDLE-CLOSE:${brokerName}] ${candle.symbol} ${candle.timeframe}:`, err instanceof Error ? err.message : String(err));
        });
    }
    if (features.alerts) {
      evaluateAlerts(brokerName, batch);
      evaluateEmaAlerts(brokerName, batch);
      evaluateEmaNotifications(brokerName, batch);
      evaluateWatchlist(brokerName, batch);
      if (features.wsBroadcast) evaluateSwing(brokerName, batch);
      if (features.pipe) evaluateEngineTicks(brokerName, batch);
    }
  });

  pipe?.on('positions', (positions) => {
    setPositions(brokerName, positions, currency, brokerOffset);
    if (features.alerts) syncEnginePositions(brokerName, positions as Parameters<typeof syncEnginePositions>[1]);
    if (features.wsBroadcast) wss.broadcastPositions(brokerName, positions, currency, brokerOffset);
    const tickets = (positions as { ticket: number }[]).map(p => p.ticket);
    entryGroups.syncOpenEntries(brokerName, (positions as { ticket: number; type: number }[]).map(p => ({ ticket: p.ticket, type: p.type })));
    syncColors(brokerName, tickets).catch((err: unknown) => {
      console.error(`[COLORS:${brokerName}]`, err instanceof Error ? err.message : String(err));
    });
  });

  pipe?.on('account', (account) => {
    currency = account.currency ?? currency;
    setAccount(brokerName, { balance: account.balance, currency: account.currency ?? currency });
    if (features.wsBroadcast) wss.broadcastAccount(brokerName, account, dayPnlNow(account, true));
  });

  // The watcher awaits each handler and logs failures with its own prefix.
  watcher?.onCandles(({ symbol, timeframe, ...data }) => upsertCandles(brokerName, symbol, timeframe, data));

  watcher?.onHistory(async (entries: BridgeTrade[]) => {
    const trades = entries.filter(e => e.type === 0 || e.type === 1);
    const operations = entries.filter(e => BALANCE_OPERATION_TYPES.has(e.type));
    await syncTrades(brokerName, trades);
    await syncBalanceOperations(brokerName, operations);
    await dayPnl.refreshOperations(brokerName);
    // The watcher only hands a history whose content changed.
    if (features.wsBroadcast) wss.broadcastTradesUpdated(brokerName);
  });

  watcher?.onAccount(async (account) => {
    currency = account.currency ?? currency;
    if (features.wsBroadcast) wss.broadcastAccount(brokerName, account, dayPnlNow(account, false));
    await saveDailyBalances(brokerName, account);
  });

  pipe?.start();
  watcher?.start();
  // Spec 049: progress of a manual candle sync, written by the EA next to its other files.
  if (features.watcher) {
    new SyncWatcher(brokerName, bridgePath, (broker, update) => {
      if (features.wsBroadcast) wss.broadcastCandleSync(broker, { ...update });
    }).start();
  }

  console.log(`[BROKER] Started: ${brokerName} | bridge: ${bridgePath}`);

  return { pipe, watcher };
}

async function main() {
  console.log(`[BACKEND] Starting | ${new Date().toISOString()}`);
  const disabled = Object.entries(config.features).filter(([, on]) => !on).map(([k]) => k);
  console.log(`[FEATURES] Disabled: ${disabled.length > 0 ? disabled.join(', ') : 'none'}`);
  await db.$connect();
  console.log('[DB] Connected');

  await refreshAlerts();
  await refreshEmaAlerts();
  console.log(`[WATCHLIST] EMA periods ${periodsKey(await loadPeriods())}`);
  await ensureSwing();
  await refreshEmaNotifications();
  startEmaNotificationRefresh();
  console.log('[ALERT] Armed alerts loaded');
  await entryGroups.load();
  console.log(`[GROUPS] ${entryGroups.getGroups().length} entry groups loaded`);

  const server = http.createServer(app);
  const wss = createWss(server);
  entryGroups.onChange(groups => { if (config.features.wsBroadcast) wss.broadcastEntryGroups(groups); });
  setBroadcaster((id, status, ticket, error, late) => wss.broadcastCommandResult(id, status, ticket, error, late));
  setAlertBroadcaster((userId, broker, symbol, price, direction) => wss.broadcastAlert(userId, broker, symbol, price, direction));
  setEmaAlertBroadcaster((userId, broker, symbol, timeframe, direction) => wss.broadcastEmaAlert(userId, broker, symbol, timeframe, direction));
  setEmaNotificationBroadcaster((fire) => wss.broadcastEmaNotification(fire.userId, { ...fire }));
  setMaTemplatesBroadcaster((userId) => wss.broadcastMaTemplates(userId));
  setSplitLayoutsBroadcaster((userId) => wss.broadcastSplitLayouts(userId));
  setStrategiesBroadcaster(() => wss.broadcastStrategies());
  onRecomputeChange(() => { if (config.features.wsBroadcast) wss.broadcastStrategies(); });
  setBrokerSymbolsBroadcaster((state) => wss.broadcastBrokerSymbols(state));
  if (config.features.alerts && config.features.wsBroadcast) startWatchlistBroadcast((rows) => wss.broadcastWatchlist(rows));
  if (config.features.wsBroadcast) startWatchlistStore();
  if (config.features.wsBroadcast) {
    setSwingRecompute(() => void recomputeSwing());
    onSwingRecomputeChange(() => wss.broadcastStrategies());
    startSwingStore();
    startSwingLive(trades => wss.broadcastSwingOpen(trades), () => wss.broadcastSwingTradesUpdated());
  }
  // Spec 077: the engine trades only where the list and the pipe run (never on a local backend).
  if (config.features.alerts && config.features.pipe) startEngine();
  onEngineEvent(event => { if (config.features.wsBroadcast) wss.broadcastEngineEvent(event); });
  if (config.features.wsBroadcast) startEngineEventsPruning();
  if (config.features.watcher) startHiddenSymbolsRollout();
  setCandleSyncBroadcaster((broker, update) => wss.broadcastCandleSync(broker, update));
  setSymbolsTurnedOnHandler((broker, symbols) => {
    syncNewSymbols(broker, symbols)
      .then((outcome) => console.log(`[SYMBOLS] ${broker}: history sync of ${symbols.join(', ')} → ${outcome}`))
      .catch((err) => console.error(`[SYMBOLS] ${broker}: history sync failed:`, err));
  });

  const watchers = config.brokers.map(({ name, bridgePath }) =>
    startBroker(name, bridgePath, wss),
  );
  // Spec 051: Settings › Server. Off for a local backend, which would report the developer's PC.
  const monitor = config.features.serverMonitor ? startServerMonitor(config.brokersFile) : null;

  prepareNotebookDir()
    .then(() => console.log(`[NOTEBOOK] Screenshots in ${config.notebookDir}`))
    .catch((err) => console.error(`[NOTEBOOK] Could not prepare ${config.notebookDir}:`, err));

  server.listen(config.port, () => {
    console.log(`[HTTP] Listening on port ${config.port}`);
    console.log(`[BROKER] Active brokers: ${config.brokers.map((b) => b.name).join(', ')}`);
  });

  process.on('SIGTERM', async () => {
    wss.close();
    watchers.forEach(({ pipe, watcher }) => { pipe?.stop(); watcher?.stop(); });
    monitor?.stop();
    server.close();
    await db.$disconnect();
  });
}

// A rejection nobody awaited is logged and the process goes on: exiting here
// would drop every broker feed for one stray promise. A synchronous throw
// outside any handler leaves unknown state, so that one still exits (pm2
// restarts it).
process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED] rejection', reason);
});
process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT] exception', err);
  process.exit(1);
});

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});

function startEngine(): void {
  onPairSignals(pair => {
    onEngineSignals(pair).catch((err: unknown) =>
      console.error(`[ENGINE] ${pair.broker} ${pair.symbol}:`, err instanceof Error ? err.message : String(err)));
  });
  loadEngineEntries().catch((err: unknown) =>
    console.error('[ENGINE] reload failed:', err instanceof Error ? err.message : String(err)));
}
