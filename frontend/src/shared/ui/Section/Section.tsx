import type { ReactNode } from 'react';
import styles from './Section.module.css';

export type SectionAccent = 'none' | 'neutral' | 'green' | 'orange' | 'red';

export interface SectionProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  accent?: SectionAccent;
  flush?: boolean;
  collapsible?: boolean;
  open?: boolean;
  onToggle?: () => void;
  summary?: ReactNode;
  children?: ReactNode;
}

export function Section({
  title, description, actions, accent = 'none', flush = false,
  collapsible = false, open = true, onToggle, summary, children,
}: SectionProps) {
  const expanded = !collapsible || open;
  const heading = (
    <div className={styles.heading}>
      <h3 className={styles.title}>{title}</h3>
      {description && <p className={styles.description}>{description}</p>}
    </div>
  );

  return (
    <section className={`${styles.section} ${styles[accent]} ${expanded ? '' : styles.collapsed}`}>
      <header className={styles.header}>
        {collapsible ? (
          <button type="button" className={styles.toggle} aria-expanded={open} onClick={onToggle}>
            <span className={styles.chevron} aria-hidden>{open ? '▾' : '▸'}</span>
            {heading}
          </button>
        ) : heading}
        {!expanded && summary && <div className={styles.summary}>{summary}</div>}
        {actions && <div className={styles.actions}>{actions}</div>}
      </header>
      {expanded && children && <div className={flush ? undefined : styles.body}>{children}</div>}
    </section>
  );
}
