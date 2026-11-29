import { IconButton } from '../../../shared/ui';
import { IconCross } from '../../../shared/ui/icons';
import { TEXT_COLORS, type TextColor } from './noteColors';
import styles from './NoteEditor.module.css';

interface ColorRowProps {
  current: TextColor | null;
  onPick: (color: TextColor | null) => void;
}

const LABELS: Record<TextColor, string> = { green: 'Green', red: 'Red', orange: 'Orange', blue: 'Blue', gold: 'Gold' };

export function ColorRow({ current, onPick }: ColorRowProps) {
  return (
    <div className={styles.colorRow} role="group" aria-label="Text colour">
      {TEXT_COLORS.map((color) => (
        <IconButton
          key={color}
          variant="bare"
          icon={<span className={styles.swatch} data-text-color={color} />}
          label={LABELS[color]}
          aria-pressed={current === color}
          className={`${styles.tool} ${current === color ? styles.swatchActive : ''}`}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onPick(color)}
        />
      ))}
      <IconButton
        variant="bare"
        icon={<IconCross size={24} />}
        label="No colour"
        className={styles.tool}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onPick(null)}
      />
    </div>
  );
}
