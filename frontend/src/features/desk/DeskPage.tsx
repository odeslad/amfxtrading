import { Outlet, useMatch, useNavigate } from 'react-router-dom';
import { IconButton, NavList, type NavItem } from '../../shared/ui';
import { IconChevron } from '../../shared/ui/icons';
import { useMediaQuery } from '../../lib/useMediaQuery';
import styles from './DeskPage.module.css';

type DeskPart = 'watchlist' | 'schemas' | 'stats' | 'engine' | 'notebook';

const PHONE = '(max-width: 768px)';

const DESK_PARTS: NavItem<DeskPart>[] = [
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'schemas', label: 'Schemas' },
  { id: 'stats', label: 'Stats' },
  { id: 'engine', label: 'Engine' },
  { id: 'notebook', label: 'Notebook' },
];

const partHref = (id: DeskPart): string => `/desk/${id}`;

// Spec 078: the study and automation tools, listed like the parts of Settings.
export function DeskPage() {
  const phone = useMediaQuery(PHONE);
  const navigate = useNavigate();
  const match = useMatch('/desk/:part');
  const current = DESK_PARTS.find(item => item.id === match?.params.part) ?? null;

  const open = (id: DeskPart) => navigate(partHref(id));

  if (phone && !current) {
    return <NavList label="Desk sections" mode="list" items={DESK_PARTS} current={null} hrefOf={partHref} onSelect={open} />;
  }

  return (
    <div className={styles.page}>
      {!phone && (
        <NavList label="Desk sections" heading="Desk" items={DESK_PARTS} current={current?.id ?? null} hrefOf={partHref} onSelect={open} />
      )}
      <main className={styles.content}>
        {phone && (
          <header className={styles.header}>
            <IconButton icon={<IconChevron size={18} direction="left" />} label="Back to Desk" variant="bare" onClick={() => navigate('/desk')} />
            <h1 className={styles.title}>{current?.label}</h1>
          </header>
        )}
        <Outlet />
      </main>
    </div>
  );
}
