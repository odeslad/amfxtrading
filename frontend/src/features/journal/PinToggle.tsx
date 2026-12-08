import type { MouseEvent } from 'react';
import { IconButton } from '../../shared/ui';
import { IconPin } from '../../shared/ui/icons';
import { togglePin, usePinnedKeys } from '../../lib/pinnedPositions';
import { posKey } from './useLivePositions';

interface PinToggleProps {
  broker: string;
  ticket: number;
}

export function PinToggle({ broker, ticket }: PinToggleProps) {
  const key = posKey(broker, ticket);
  const pinned = usePinnedKeys().includes(key);

  const handleClick = (e: MouseEvent) => {
    e.stopPropagation();
    togglePin(key);
  };

  return (
    <IconButton
      icon={<IconPin size={13} />}
      label={pinned ? 'Unpin from side menu' : 'Pin to side menu'}
      variant="bare"
      tone={pinned ? 'active' : 'neutral'}
      aria-pressed={pinned}
      onClick={handleClick}
      onDoubleClick={e => e.stopPropagation()}
    />
  );
}
