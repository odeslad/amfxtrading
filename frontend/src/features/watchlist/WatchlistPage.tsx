import { useSearchParams } from 'react-router-dom';
import { Tabs, type TabItem } from '../../shared/ui';
import { BookPage } from '../book/BookPage';
import { useWatchlist } from './useWatchlist';
import { WatchlistTable } from './WatchlistTable';
import styles from './WatchlistPage.module.css';

type WatchlistTab = 'watchlist' | 'schemas';

const TABS: TabItem<WatchlistTab>[] = [
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'schemas', label: 'Schemas' },
];

// Spec 073: the Watchlist section; Schemas keeps the book as it was.
export function WatchlistPage() {
  const [params, setParams] = useSearchParams();
  const tab: WatchlistTab = params.get('tab') === 'schemas' ? 'schemas' : 'watchlist';
  const { rows, loading } = useWatchlist();

  const selectTab = (next: WatchlistTab) => setParams(next === 'schemas' ? { tab: 'schemas' } : {}, { replace: true });

  return (
    <div className={styles.page}>
      <Tabs tabs={TABS} active={tab} onChange={selectTab} label="Watchlist" />
      {tab === 'watchlist' ? <WatchlistTable rows={rows} loading={loading} /> : <BookPage />}
    </div>
  );
}
