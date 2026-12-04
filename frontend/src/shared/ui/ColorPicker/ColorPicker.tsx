import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './ColorPicker.module.css';

export interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  palette: readonly string[];
  label?: string;
  inline?: boolean;
}

const GAP = 6;

function placePopover(swatch: HTMLElement, popover: HTMLElement): void {
  const anchor = swatch.getBoundingClientRect();
  const { width, height } = popover.getBoundingClientRect();
  const maxLeft = document.documentElement.clientWidth - width - GAP;
  const below = anchor.bottom + GAP;
  const fitsBelow = below + height + GAP <= window.innerHeight;
  popover.style.left = `${Math.max(GAP, Math.min(anchor.left, maxLeft))}px`;
  popover.style.top = `${fitsBelow ? below : Math.max(GAP, anchor.top - GAP - height)}px`;
}

export function ColorPicker({ value, onChange, palette, label = 'Colour', inline = false }: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (open && ref.current && popoverRef.current) placePopover(ref.current, popoverRef.current);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handlePointer(event: MouseEvent) {
      const target = event.target as Node;
      if (!ref.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    function handleMove() {
      setOpen(false);
    }
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleMove, true);
    window.addEventListener('resize', handleMove);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleMove, true);
      window.removeEventListener('resize', handleMove);
    };
  }, [open]);

  function pick(color: string) {
    onChange(color);
    setOpen(false);
  }

  const cells = palette.map((color) => (
    <button
      key={color}
      type="button"
      aria-label={color}
      aria-pressed={color === value}
      className={`${styles.cell} ${color === value ? styles.cellActive : ''}`}
      style={{ background: color }}
      onClick={() => pick(color)}
    />
  ));

  if (inline) {
    return <div className={styles.inline} role="group" aria-label={label}>{cells}</div>;
  }

  return (
    <div ref={ref} className={styles.wrap}>
      <button
        type="button"
        className={styles.swatch}
        style={{ background: value }}
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      />
      {open && createPortal(
        <div ref={popoverRef} className={styles.popover}>
          {cells}
        </div>,
        document.body,
      )}
    </div>
  );
}
