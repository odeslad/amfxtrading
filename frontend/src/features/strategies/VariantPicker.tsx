import { IconButton, Select } from '../../shared/ui';
import { IconEdit } from '../../shared/ui/icons';
import type { Variant } from '../../lib/useStrategies';
import { variantText } from './strategyRules';

interface VariantPickerProps {
  variants: Variant[];
  value: number;
  onChange: (id: number) => void;
  onEdit: () => void;
  id?: string;
  withFrom?: boolean;
}

// Spec 093: chooses a variant (name and From at a glance); the pencil opens the variants panel.
export function VariantPicker({ variants, value, onChange, onEdit, id, withFrom = true }: VariantPickerProps) {
  return (
    <>
      <Select id={id} size="sm" aria-label="Variant" value={value} onChange={e => onChange(Number(e.target.value))}>
        {variants.map(v => <option key={v.id} value={v.id}>{variantText(v, withFrom)}</option>)}
      </Select>
      <IconButton icon={<IconEdit />} label="Edit variants" onClick={onEdit} />
    </>
  );
}
