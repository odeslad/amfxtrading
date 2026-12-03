import { Button } from '../Button/Button';
import styles from './AlertNotices.module.css';

export interface AlertNoticeItem {
  id: string;
  title: string;
  text: string;
}

export interface AlertNoticesProps {
  notices: readonly AlertNoticeItem[];
  onClose: (id: string) => void;
  onView: (id: string) => void;
}

// Spec 071: persistent notices, newest first, each closed by the user or by View.
export function AlertNotices({ notices, onClose, onView }: AlertNoticesProps) {
  if (notices.length === 0) return null;

  return (
    <div className={styles.stack} aria-live="polite">
      {notices.map(n => (
        <div key={n.id} className={styles.notice} role="status">
          <div className={styles.head}>
            <span>{n.title}</span>
            <button type="button" className={styles.close} aria-label="Close" onClick={() => onClose(n.id)}>×</button>
          </div>
          <div className={styles.text}>{n.text}</div>
          <div className={styles.actions}>
            <Button size="sm" onClick={() => onClose(n.id)}>Close</Button>
            <Button size="sm" variant="primary" onClick={() => onView(n.id)}>View</Button>
          </div>
        </div>
      ))}
    </div>
  );
}
