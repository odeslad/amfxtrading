import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { getLivePositions, getReportedBrokers, posKey, useLivePositionsByKeys } from '../../features/journal/useLivePositions';
import { fmtPnl, isBuySide, isPending, netPnl } from '../../features/journal/utils/position';
import { stalePins, unpinAll, usePinnedKeys } from '../../lib/pinnedPositions';
import { usePinnedAccounts } from '../../lib/pinnedAccounts';
import { IconAccount } from '../../shared/ui/icons';
import { usePinnedAccountProfit } from './usePinnedAccountProfit';
import styles from './PinnedBar.module.css';

const PRUNE_EVERY_MS = 1000;

export function PinnedBar() {
  const accounts = usePinnedAccounts();
  const profits = usePinnedAccountProfit(accounts);
  const keys = usePinnedKeys();
  const rows = useLivePositionsByKeys(keys) ?? [];
  const missingSince = useRef(new Map<string, number>());

  useEffect(() => {
    if (keys.length === 0) return;
    const prune = () => {
      const openKeys = new Set(getLivePositions().filter(p => !isPending(p.type)).map(p => posKey(p.broker!, p.ticket)));
      unpinAll(stalePins(keys, openKeys, getReportedBrokers(), missingSince.current, Date.now()));
    };
    prune();
    const id = window.setInterval(prune, PRUNE_EVERY_MS);
    return () => window.clearInterval(id);
  }, [keys]);

  const positions = rows.filter(p => !isPending(p.type));
  if (positions.length === 0 && accounts.length === 0) return null;

  return (
    <nav className={styles.root} aria-label="Pinned">
      {accounts.map(broker => {
        const live = profits.get(broker);
        const tone = live == null ? styles.muted : live.profit >= 0 ? styles.buy : styles.sell;
        return (
          <NavLink key={`account:${broker}`} to={`/journal?${new URLSearchParams({ broker }).toString()}`} className={styles.item}>
            <span className={styles.line}>
              <IconAccount size={11} color="var(--muted)" />
              <span className={tone}>{live == null ? '—' : fmtPnl(live.profit, live.currency)}</span>
            </span>
            <span className={styles.accountBroker}>{broker}</span>
          </NavLink>
        );
      })}
      {positions.map(p => {
        const pnl = netPnl(p);
        const to = `/chart?${new URLSearchParams({ broker: p.broker ?? '', symbol: p.symbol }).toString()}`;
        return (
          <NavLink key={posKey(p.broker!, p.ticket)} to={to} className={styles.item}>
            <span className={styles.line}>
              <span className={isBuySide(p.type) ? styles.buy : styles.sell}>{p.symbol}</span>
              <span className={pnl >= 0 ? styles.buy : styles.sell}>{fmtPnl(pnl, p.currency)}</span>
            </span>
            <span className={styles.broker}>{p.broker}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
