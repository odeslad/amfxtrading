import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { IsoDateInput, Loading, Select, Tabs, type TabItem } from '../../shared/ui';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { isBrokerVisible, isSymbolVisible, useVisibility } from '../../lib/visibility';
import { useLocalStorage } from '../../lib/useLocalStorage';
import { useWatchlist } from './useWatchlist';
import { WatchlistTable } from './WatchlistTable';
import { crossedFrom, DAY_START_HOUR, hourLabel, rowKey, withTarget } from './watchlistFormat';
import { anyTp, signalTp } from '../strategies/tpCase';
import type { WatchlistRow } from './useWatchlist';
import { inVariant } from '../strategies/crosses';
import { SWING_ID, useStrategies, type Strategy, type Variant } from '../../lib/useStrategies';
import { inPause } from '../strategies/strategyRules';
import { useDeskVariant } from '../strategies/useDeskVariant';
import { StrategyBar } from '../strategies/StrategyBar';
import { VariantPicker } from '../strategies/VariantPicker';
import { VariantsPanel } from '../strategies/VariantsPanel';
import { StrategySettingsPanel } from '../strategies/StrategySettingsPanel';
import { SignalDetailPanel } from './SignalDetailPanel';
import { brokerToday, type DetailQuery } from './useSignalDetail';
import { WatchlistStats } from './stats/WatchlistStats';
import { useSwingTrades } from '../swing/useSwingTrades';
import { SwingTables } from '../swing/SwingTables';
import { totalR as swingTotalR } from '../swing/swingFormat';
import { SwingTradePanel } from '../swing/SwingTradePanel';
import { tradeKey } from '../swing/swingChartMath';
import styles from './WatchlistPage.module.css';

type WatchlistTab = 'watchlist' | 'stats';

const TABS: TabItem<WatchlistTab>[] = [
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'stats', label: 'Stats' },
];

const ALL_BROKERS = '';

function Total({ label, r }: { label: string; r: number }) {
  return (
    <span className={styles.total}>
      <span className={styles.label}>{label}</span>
      <span className={r > 0 ? styles.up : r < 0 ? styles.down : undefined}>{r > 0 ? '+' : ''}{r.toFixed(2)}R</span>
    </span>
  );
}

// The row counting only the signals the variant trades (from its hour, outside the strategy's pause),
// each closed at the TP of its case against the pair's D1 trend if it reached it (spec 095).
function rowFrom(row: WatchlistRow, strategy: Strategy, variant: Variant): WatchlistRow {
  const { fromHour: hour } = variant;
  const { settings } = strategy;
  const { pauseFrom, pauseTo } = settings;
  if (row.daySignals.length === 0) return row;
  const kept = row.daySignals.filter(s => crossedFrom(s.crossAt, hour) && !inPause(s.crossAt, pauseFrom, pauseTo));
  if (kept.length === row.daySignals.length && !anyTp(settings)) return row;
  const dayR = kept.length === 0 ? null : Math.round(kept.reduce((sum, s) => sum + (withTarget(s.r, s.mfeR, signalTp(settings, s.direction, row.d1State)) ?? 0), 0) * 100) / 100;
  if (kept.length > 0) return { ...row, signals: kept.length, dayR };
  return { ...row, signals: 0, r: null, riskPips: null, resultPips: null, mfeR: null, mfePips: null, dayR: null };
}

// Spec 073: the Watchlist section; Schemas lives in Desk. The broker filter sits
// in the tab bar, as in Stats.
export function WatchlistPage() {
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab');
  const tab: WatchlistTab = tabParam === 'stats' ? tabParam : 'watchlist';
  const [day, setDay] = useState(brokerToday);
  const live = day === brokerToday();
  const { rows, loading } = useWatchlist(day, live);
  const split = useMediaQuery('(min-width: 769px)');
  const visibility = useVisibility();
  const [broker, setBroker] = useLocalStorage('watchlist.broker', ALL_BROKERS);
  const [detail, setDetail] = useState<DetailQuery | null>(null);
  const strategiesApi = useStrategies();
  const strategies = strategiesApi.strategies ?? [];
  const [strategyId, setStrategyId] = useState<string | null>(null);
  const strategy = strategies.find(s => s.id === strategyId) ?? strategies[0];
  const [variant, chooseVariant] = useDeskVariant(strategy);
  const [variantsOpen, setVariantsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const fromHour = variant?.fromHour ?? DAY_START_HOUR;
  const isSwing = strategy?.id === SWING_ID;
  const swing = useSwingTrades(isSwing && tab === 'watchlist');

  const inView = <T extends { broker: string; symbol: string }>(items: T[]): T[] =>
    items.filter(item => isBrokerVisible(visibility, item.broker) && isSymbolVisible(visibility, item.broker, item.symbol));
  const visible = inView(rows);
  const swingVisible = { open: inView(swing.open), closed: inView(swing.closed) };
  const brokerSource = isSwing ? [...swingVisible.open, ...swingVisible.closed] : visible;
  const brokers = [...new Set(brokerSource.map(item => item.broker))].sort((a, b) => a.localeCompare(b));
  const selected = brokers.includes(broker) ? broker : ALL_BROKERS;
  const ofBroker = <T extends { broker: string }>(items: T[]): T[] =>
    (selected === ALL_BROKERS ? items : items.filter(item => item.broker === selected));
  const filtered = ofBroker(visible);
  const swingOf = (trades: typeof swing.open) => (variant ? ofBroker(trades).filter(t => inVariant(variant, t.symbol)) : []);
  const swingOpen = swingOf(swingVisible.open);
  const swingClosed = swingOf(swingVisible.closed);
  const [swingDetailKey, setSwingDetailKey] = useState<string | null>(null);
  const swingDetail = isSwing ? [...swingOpen, ...swingClosed].find(t => tradeKey(t) === swingDetailKey) ?? null : null;
  const shown = strategy && variant ? filtered.filter(row => inVariant(variant, row.symbol)).map(row => rowFrom(row, strategy, variant)) : [];
  const pausedCount = strategy ? filtered.reduce((n, row) => n + row.daySignals.filter(s => inPause(s.crossAt, strategy.settings.pauseFrom, strategy.settings.pauseTo)).length, 0) : 0;
  const totalR = Math.round(shown.reduce((sum, row) => sum + (row.dayR ?? 0), 0) * 100) / 100;

  const selectTab = (next: WatchlistTab) => setParams(next === 'watchlist' ? {} : { tab: next }, { replace: true });

  const brokerFilter = tab === 'watchlist' && (
    <div className={styles.filters}>
    {isSwing ? (
      <>
        <Total label="Open" r={swingTotalR(swingOpen)} />
        <Total label="Closed 3m" r={swingTotalR(swingClosed)} />
      </>
    ) : (
      <>
        <label className={styles.field}>
          <span className={styles.label}>Day</span>
          <IsoDateInput size="sm" value={day} onChange={next => next && setDay(next)} aria-label="Day" />
        </label>
        <Total label="Total" r={totalR} />
      </>
    )}
    <label className={styles.field}>
      <span className={styles.label}>Broker</span>
      <Select size="sm" value={selected} onChange={e => setBroker(e.target.value)}>
        <option value={ALL_BROKERS}>All</option>
        {brokers.map(b => <option key={b} value={b}>{b.toUpperCase()}</option>)}
      </Select>
    </label>
    </div>
  );

  if (tabParam === 'schemas') return <Navigate to="/desk/schemas" replace />;

  const [, month, date] = day.split('-');
  const paused = pausedCount > 0 ? ` · ${pausedCount} in pause` : '';
  const caption = `Day ${date}/${month} from ${hourLabel(fromHour)}${paused}`;
  const splitView = isSwing ? tab === 'watchlist' && swingDetail !== null : split && detail !== null;

  return (
    <div className={`${styles.page} ${splitView ? styles.split : ''}`}>
      <Tabs tabs={TABS} active={tab} onChange={selectTab} label="Watchlist" actions={brokerFilter || undefined} />
      {strategy && variant ? (
        <StrategyBar strategies={strategies} strategy={strategy} onStrategy={setStrategyId} onSettings={() => setSettingsOpen(true)}>
          <VariantPicker variants={strategy.variants} value={variant.id} onChange={chooseVariant} onEdit={() => setVariantsOpen(true)} withFrom={!isSwing} />
        </StrategyBar>
      ) : <Loading />}
      {strategy && <StrategySettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} strategy={strategy} api={strategiesApi} />}
      {strategy && variant && (
        <VariantsPanel
          open={variantsOpen}
          onClose={() => setVariantsOpen(false)}
          strategy={strategy}
          variantId={variant.id}
          onVariant={chooseVariant}
          api={strategiesApi}
        />
      )}
      {!strategy || !variant ? null : tab === 'watchlist' && isSwing ? (
        <div className={swingDetail ? styles.swingRow : undefined}>
          <div className={swingDetail ? styles.swingList : undefined}>
            <SwingTables
              open={swingOpen}
              closed={swingClosed}
              loading={swing.loading}
              detailKey={swingDetail ? swingDetailKey : null}
              onDetail={trade => setSwingDetailKey(key => (key === tradeKey(trade) ? null : tradeKey(trade)))}
            />
          </div>
          {swingDetail && (
            <SwingTradePanel
              trade={swingDetail}
              h1Fast={strategy.settings.h1Fast}
              h1Slow={strategy.settings.h1Slow}
              onClose={() => setSwingDetailKey(null)}
            />
          )}
        </div>
      ) : tab === 'watchlist' ? (
        <>
          <div className={splitView ? styles.listPane : undefined}>
          <WatchlistTable
            rows={shown}
            loading={loading}
            detailKey={detail ? rowKey(detail) : null}
            caption={caption}
            live={live}
            periods={strategy.settings}
            onDetail={row => setDetail({ broker: row.broker, symbol: row.symbol, day })}
          />
          </div>
          {detail && (
            <div className={splitView ? styles.detailPane : undefined}>
              <SignalDetailPanel query={detail} fromHour={fromHour} settings={strategy.settings} onChange={setDetail} onClose={() => setDetail(null)} />
            </div>
          )}
        </>
      ) : <WatchlistStats strategy={strategy} variant={variant} broker={broker} onBroker={setBroker} />}
    </div>
  );
}
