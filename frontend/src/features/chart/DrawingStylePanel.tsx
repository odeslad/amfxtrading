import { useState } from 'react';
import { Button, ColorPicker, FieldLabel, IconButton, LinkButton, Popover, Segmented } from '../../shared/ui';
import type { DrawingStyle, DrawingStyleTarget, TrendlineAppearance, TrendlineStyle } from './DrawingTools';
import { TRENDLINE_COLORS, TRENDLINE_WIDTHS } from './drawingStyle';
import styles from './DrawingStylePanel.module.css';

interface DrawingStylePanelProps {
  target: DrawingStyleTarget;
  defaults: TrendlineAppearance;
  x: number;
  y: number;
  onChange: (patch: DrawingStyle) => void;
  onClose: () => void;
}

const DESKTOP_QUERY = '(min-width: 769px)';
const PANEL_WIDTH_PX = 260;
const WIDTH_OPTIONS = TRENDLINE_WIDTHS.map(w => ({ value: String(w), label: `${w}px` }));
const STYLE_OPTIONS: { value: TrendlineStyle; label: string }[] = [
  { value: 'solid', label: 'Solid' },
  { value: 'dashed', label: 'Dashed' },
  { value: 'dotted', label: 'Dotted' },
];

// Spec 072: colour, width and style of one trendline or rectangle; unset values follow Settings.
export function DrawingStylePanel({ target, defaults, x, y, onChange, onClose }: DrawingStylePanelProps) {
  const [own, setOwn] = useState<DrawingStyle>({ color: target.color, width: target.width, style: target.style });
  const desktop = window.matchMedia(DESKTOP_QUERY).matches;
  const position = desktop
    ? { left: x, top: y, width: PANEL_WIDTH_PX }
    : { position: 'fixed' as const, left: 0, right: 0, bottom: 0, zIndex: 50 };

  const apply = (patch: DrawingStyle) => {
    setOwn(current => ({ ...current, ...patch }));
    onChange(patch);
  };

  const resetToDefault = () => apply({ color: undefined, width: undefined, style: undefined });

  const defaultHint = (set: boolean) => (set ? null : <span className={styles.default}>default (Settings)</span>);

  return (
    <Popover open onClose={onClose} style={position}>
      <div className={desktop ? styles.panel : `${styles.panel} ${styles.sheet}`}>
        <div className={styles.header}>
          <span>{target.kind === 'rect' ? 'Rectangle style' : 'Trendline style'}</span>
          <IconButton icon="×" label="Close" variant="bare" onClick={onClose} />
        </div>
        <div>
          <div className={styles.label}><FieldLabel>Colour</FieldLabel>{target.kind === 'rect' && own.color ? <span className={styles.default}>border + fill</span> : defaultHint(own.color !== undefined)}</div>
          <ColorPicker value={own.color ?? defaults.color} palette={TRENDLINE_COLORS} onChange={color => apply({ color })} label="Drawing colour" inline />
        </div>
        <div>
          <div className={styles.label}><FieldLabel>Width</FieldLabel>{defaultHint(own.width !== undefined)}</div>
          <Segmented options={WIDTH_OPTIONS} value={String(own.width ?? defaults.width)} onChange={w => apply({ width: Number(w) })} label="Drawing width" size={desktop ? 'sm' : 'md'} stretch />
        </div>
        <div>
          <div className={styles.label}><FieldLabel>Style</FieldLabel>{defaultHint(own.style !== undefined)}</div>
          <Segmented options={STYLE_OPTIONS} value={own.style ?? defaults.style} onChange={style => apply({ style })} label="Drawing style" size={desktop ? 'sm' : 'md'} stretch />
        </div>
        <div className={styles.footer}>
          <LinkButton onClick={resetToDefault}>Reset to default</LinkButton>
          <Button size="sm" onClick={onClose}>Close</Button>
        </div>
      </div>
    </Popover>
  );
}
