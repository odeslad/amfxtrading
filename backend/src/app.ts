import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRouter from './routes/auth';
import commandsRouter from './routes/commands';
import tradesRouter from './routes/trades';
import balancesRouter from './routes/balances';
import positionsRouter from './routes/positions';
import settingsRouter from './routes/settings';
import symbolsRouter from './routes/symbols';
import candlesRouter from './routes/candles';
import candleSyncRouter from './routes/candle-sync';
import drawingsRouter from './routes/drawings';
import alertsRouter from './routes/alerts';
import emaAlertsRouter from './routes/ema-alerts';
import emaNotificationsRouter from './routes/ema-notifications';
import setupLevelsRouter from './routes/setup-levels';
import pushRouter from './routes/push';
import statsRouter from './routes/stats';
import bookRouter from './routes/book';
import serverRouter from './routes/server';
import maTemplatesRouter from './routes/ma-templates';
import brokerSymbolsRouter from './routes/broker-symbols';
import entryGroupsRouter from './routes/entry-groups';
import splitLayoutsRouter from './routes/split-layouts';
import strategiesRouter from './routes/strategies';
import notebookRouter from './routes/notebook';
import watchlistRouter from './routes/watchlist';
import swingRouter from './routes/swing';
import engineRouter from './routes/engine';
import backtestSessionsRouter from './routes/backtest-sessions';
import { requireAuth } from './middleware/requireAuth';
import { errorHandler } from './middleware/errors';
import { version } from './version';
import { ALLOWED_ORIGINS } from './ws/policy';
import { healthReport, snapshot } from './store/liveness';

const startedAt = new Date();
const app = express();

// One hop (nginx) in front of us, itself behind Cloudflare: lets req.ip read the
// client address from X-Forwarded-For instead of nginx's.
app.set('trust proxy', 1);

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    const allowed = ALLOWED_ORIGINS.some(o => typeof o === 'string' ? o === origin : o.test(origin));
    cb(allowed ? null : new Error('Not allowed by CORS'), allowed);
  },
  credentials: true,
}));

// Saved backtest sessions carry a larger body: their router has its own parser (spec 110).
const json = express.json();
app.use((req, res, next) => (req.path.startsWith('/backtest-sessions') ? next() : json(req, res, next)));
app.use(cookieParser());

app.get('/health', (_req, res) => res.json(healthReport(new Date(), startedAt, snapshot())));
app.get('/version', (_req, res) => res.json(version));
app.use('/auth', authRouter);
app.use('/commands', requireAuth, commandsRouter);
app.use('/trades', requireAuth, tradesRouter);
app.use('/positions', requireAuth, positionsRouter);
app.use('/balances', requireAuth, balancesRouter);
app.use('/settings', requireAuth, settingsRouter);
app.use('/symbols', requireAuth, symbolsRouter);
app.use('/candles', requireAuth, candlesRouter);
app.use('/candle-sync', requireAuth, candleSyncRouter);
app.use('/drawings', requireAuth, drawingsRouter);
app.use('/alerts', requireAuth, alertsRouter);
app.use('/ema-alerts', requireAuth, emaAlertsRouter);
app.use('/ema-notifications', requireAuth, emaNotificationsRouter);
app.use('/setup-levels', requireAuth, setupLevelsRouter);
app.use('/push', requireAuth, pushRouter);
app.use('/stats', requireAuth, statsRouter);
app.use('/book', requireAuth, bookRouter);
app.use('/server', requireAuth, serverRouter);
app.use('/ma-templates', requireAuth, maTemplatesRouter);
app.use('/broker-symbols', requireAuth, brokerSymbolsRouter);
app.use('/entry-groups', requireAuth, entryGroupsRouter);
app.use('/split-layouts', requireAuth, splitLayoutsRouter);
app.use('/backtest-sessions', requireAuth, backtestSessionsRouter);
app.use('/strategies', requireAuth, strategiesRouter);
app.use('/notebook', requireAuth, notebookRouter);
app.use('/watchlist', requireAuth, watchlistRouter);
app.use('/swing', requireAuth, swingRouter);
app.use('/engine', requireAuth, engineRouter);

app.use(errorHandler);

export default app;
