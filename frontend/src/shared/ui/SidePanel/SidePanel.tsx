import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { IconButton } from '../IconButton/IconButton';
import styles from './SidePanel.module.css';

export type SidePanelWidth = 'default' | 'wide';

const DOCKED_MIN_WIDTH = 320;
const DOCKED_NEIGHBOUR_MIN_WIDTH = 360;

export interface SidePanelProps {
  open: boolean;
  title: ReactNode;
  onClose: () => void;
  width?: SidePanelWidth;
  docked?: boolean;
  dockedWidth?: number;                            // px; with onDockedWidthChange the left edge is draggable
  onDockedWidthChange?: (width: number) => void;
  footer?: ReactNode;
  headerAside?: ReactNode;
  children: ReactNode;
}

export function SidePanel({
  open,
  title,
  onClose,
  width = 'default',
  docked = false,
  dockedWidth,
  onDockedWidthChange,
  footer,
  headerAside,
  children,
}: SidePanelProps) {
  const panelRef = useRef<HTMLElement>(null);
  const [resizing, setResizing] = useState(false);

  useEffect(() => {
    if (!open || docked) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, docked, onClose]);

  useEffect(() => {
    if (!resizing) return;
    document.body.classList.add('sidePanelResizing');
    return () => document.body.classList.remove('sidePanelResizing');
  }, [resizing]);

  if (docked && !open) return null;

  const resizable = docked && onDockedWidthChange !== undefined;

  function startResize(event: ReactPointerEvent<HTMLDivElement>) {
    const panel = panelRef.current;
    const row = panel?.parentElement;
    if (!panel || !row || !onDockedWidthChange || event.button !== 0) return;
    event.preventDefault();
    const right = panel.getBoundingClientRect().right;
    const max = Math.max(DOCKED_MIN_WIDTH, row.getBoundingClientRect().width - DOCKED_NEIGHBOUR_MIN_WIDTH);
    const onMove = (ev: PointerEvent) => onDockedWidthChange(Math.round(Math.min(max, Math.max(DOCKED_MIN_WIDTH, right - ev.clientX))));
    const onUp = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      setResizing(false);
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    setResizing(true);
  }

  const classes = [
    styles.panel,
    styles[width],
    docked ? styles.docked : '',
    docked && dockedWidth !== undefined ? styles.resized : '',
    open ? styles.open : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {open && !docked && <div className={styles.backdrop} onClick={onClose} aria-hidden="true" />}
      <aside
        ref={panelRef}
        className={classes}
        style={docked && dockedWidth !== undefined ? ({ '--docked-w': `${dockedWidth}px` } as CSSProperties) : undefined}
        aria-hidden={!open}
        inert={!open}
      >
        {resizable && (
          <div
            className={`${styles.resizeHandle} ${resizing ? styles.resizeHandleActive : ''}`}
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize the panel"
            onPointerDown={startResize}
          />
        )}
        <header className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          <div className={styles.headerAside}>
            {headerAside}
            <IconButton icon="×" label="Close" variant="bare" onClick={onClose} />
          </div>
        </header>
        <div className={styles.body}>{children}</div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </aside>
    </>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  title: ReactNode;
  description: ReactNode;
  detail?: ReactNode;
  confirmLabel?: string;
  confirmingLabel?: string;
  confirming?: boolean;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  detail,
  confirmLabel = 'Confirm',
  confirmingLabel = 'Working…',
  confirming = false,
  tone = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <SidePanel open={open} title={title} onClose={onCancel}>
      <div className={styles.confirm}>
        <p className={styles.description}>{description}</p>
        {detail && <p className={styles.detail}>{detail}</p>}
        <div className={styles.confirmActions}>
          <button
            type="button"
            className={`${styles.bigButton} ${tone === 'danger' ? styles.confirmDanger : styles.confirmPrimary}`}
            onClick={onConfirm}
            disabled={confirming}
          >
            {confirming ? confirmingLabel : confirmLabel}
          </button>
          <button type="button" className={`${styles.bigButton} ${styles.cancel}`} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </SidePanel>
  );
}

export interface FilterPanelProps {
  open: boolean;
  title?: ReactNode;
  onClose: () => void;
  onReset?: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

export function FilterPanel({ open, title = 'Filters', onClose, onReset, footer, children }: FilterPanelProps) {
  return (
    <SidePanel
      open={open}
      title={title}
      onClose={onClose}
      footer={
        onReset || footer ? (
          <div className={styles.filterFooter}>
            {onReset && (
              <button type="button" className={`${styles.bigButton} ${styles.cancel}`} onClick={onReset}>
                Reset
              </button>
            )}
            {footer}
          </div>
        ) : undefined
      }
    >
      <div className={styles.form}>{children}</div>
    </SidePanel>
  );
}
