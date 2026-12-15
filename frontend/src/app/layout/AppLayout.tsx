import { useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth';
import { IconJournal, IconChart, IconBacktest, IconDesk, IconSettings, IconSignOut } from '../../shared/ui/icons';
import { Toaster } from '../../shared/ui/Toast/Toaster';
import { AlertNotices } from '../../shared/ui/AlertNotices/AlertNotices';
import { addAlertNotice, alertNoticeLink, closeAlertNotice, crossAlertNotice, priceAlertNotice, useAlertNotices } from '../../lib/alertNotices';
import { subscribe, subscribeResync } from '../../lib/ws';
import { addToast } from '../../lib/toast';
import { takeBatchResult } from '../../lib/commandBatch';
import { playAlertBeep, unlockAlertSound } from '../../lib/beep';
import { useBuildInfo } from '../../lib/useBuildInfo';
import { loadEntryGroups, setEntryGroups } from '../../lib/useEntryGroups';
import type { EntryGroup } from '../../lib/entryGroups';
import { loadVisibility, setBrokerSymbols, type BrokerSymbolsState } from '../../lib/visibility';
import { useLivePositionsFeed } from '../../features/journal/useLivePositions';
import { PinnedBar } from './PinnedBar';
import styles from './AppLayout.module.css';

const DESKTOP_QUERY = '(min-width: 769px)';

const NAV = [
  { label: 'Journal', to: '/journal', icon: <IconJournal /> },
  { label: 'Chart', to: '/chart', icon: <IconChart /> },
  { label: 'Backtest', to: '/backtest', icon: <IconBacktest />, desktopOnly: true },
  { label: 'Desk', to: '/desk', icon: <IconDesk /> },
  { label: 'Settings', to: '/settings', icon: <IconSettings /> },
];
const MOBILE_NAV = NAV.filter(item => !item.desktopOnly);

export function AppLayout() {
  const { user, logout } = useAuth();
  const build = useBuildInfo();
  const navigate = useNavigate();
  const alertNotices = useAlertNotices();
  useLivePositionsFeed();

  useEffect(() => {
    const ac = new AbortController();
    loadVisibility(ac.signal);
    loadEntryGroups(ac.signal);
    const stopResync = subscribeResync(() => {
      loadVisibility(ac.signal);
      loadEntryGroups(ac.signal);
    });
    return () => {
      stopResync();
      ac.abort();
    };
  }, []);

  useEffect(() => unlockAlertSound(), []);

  const viewAlertNotice = (id: string) => {
    const notice = alertNotices.find(n => n.id === id);
    closeAlertNotice(id);
    if (notice) navigate(alertNoticeLink(notice));
  };

  useEffect(() => subscribe((data) => {
    if (typeof data !== 'object' || data === null) return;
    const msg = data as { type: string; id: string; status: string; ticket?: number; error?: string };
    // A price or moving average alert of this user: audible on any screen, even in the background.
    if (msg.type === 'alert' || msg.type === 'ema_alert') {
      playAlertBeep();
      // Spec 071: on desktop, a notice says which alert fired.
      if (window.matchMedia(DESKTOP_QUERY).matches) {
        addAlertNotice(msg.type === 'alert'
          ? priceAlertNotice(data as Parameters<typeof priceAlertNotice>[0])
          : crossAlertNotice(data as Parameters<typeof crossAlertNotice>[0]));
      }
    }
    if (msg.type === 'entry_groups') {
      setEntryGroups((data as { groups: EntryGroup[] }).groups);
      return;
    }
    if (msg.type === 'broker_symbols') {
      setBrokerSymbols(data as BrokerSymbolsState);
      return;
    }
    if (msg.type === 'ema_notification') {
      const n = data as { symbol: string; timeframe: string; broker: string; kind: 'cross' | 'approach'; direction: 'buy' | 'sell'; gapPips: number };
      const side = n.direction === 'buy' ? 'bullish' : 'bearish';
      const what = n.kind === 'cross' ? `${side} cross` : `${side} approach (${Math.abs(n.gapPips).toFixed(1)} p)`;
      addToast(`${n.symbol} ${n.timeframe} · ${what} · ${n.broker}`, n.direction === 'buy' ? 'success' : 'error', 8000);
      return;
    }
    if (msg.type !== 'command_result') return;
    if (takeBatchResult(msg)) return;
    if (msg.status === 'ok') {
      const detail = msg.ticket != null ? ` — ticket #${msg.ticket}` : '';
      addToast(`Order executed${detail}`, 'success');
    } else if (msg.status === 'timeout') {
      addToast('No response from EA', 'error');
    } else {
      addToast(msg.error ?? `EA error: ${msg.status}`, 'error');
    }
  }), []);

  return (
    <div className={styles.root}>
      <header className={styles.topbar}>
        <span className={styles.brand}>AMFX</span>
        <PinnedBar />
        <div className={styles.userBar}>
          <span className={styles.email}>{user?.email}</span>
          <button className={styles.logoutBtn} onClick={logout} title="Sign out"><IconSignOut size={13} /></button>
        </div>
      </header>

      <div className={styles.body}>
        {/* Desktop sidebar */}
        <nav className={styles.sidebar}>
          {NAV.map(({ label, to, icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
              }
            >
              <span className={styles.navIcon}>{icon}</span>
              <span className={styles.navLabel}>{label}</span>
            </NavLink>
          ))}
        </nav>

        <main className={styles.main}>
          <Outlet />
        </main>
      </div>

      <footer className={styles.footer}>
        AMFX Trading Terminal v2.0 &nbsp;·&nbsp; © {new Date().getFullYear()} &nbsp;·&nbsp;
        <span className={styles.build}>build: {build.frontend}.{build.backend ?? '?'}.{build.ea ?? '?'}</span>
      </footer>

      <Toaster />
      <AlertNotices notices={alertNotices} onClose={closeAlertNotice} onView={viewAlertNotice} />

      {/* Mobile bottom nav */}
      <nav className={styles.bottomNav}>
        {MOBILE_NAV.map(({ label, to, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `${styles.bottomNavItem} ${isActive ? styles.bottomNavItemActive : ''}`
            }
          >
            {icon}
            <span className={styles.bottomNavLabel}>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
