import { useCallback, useState } from 'react';
import type { Strategy, Variant } from '../../lib/useStrategies';

const VARIANT_KEY = 'desk.variant';

const storedId = (): number | null => {
  const raw = localStorage.getItem(VARIANT_KEY);
  return raw === null ? null : Number(raw);
};

// Spec 093: the variant the desk reads, kept on the device; the first one while none is chosen.
export function useDeskVariant(strategy: Strategy | undefined): [Variant | undefined, (id: number) => void] {
  const [id, setId] = useState<number | null>(storedId);
  const variant = strategy?.variants.find(v => v.id === id) ?? strategy?.variants[0];
  const choose = useCallback((next: number) => {
    localStorage.setItem(VARIANT_KEY, String(next));
    setId(next);
  }, []);
  return [variant, choose];
}
