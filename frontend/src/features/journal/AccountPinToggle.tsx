import type { MouseEvent } from 'react';
import { IconButton } from '../../shared/ui';
import { IconPin } from '../../shared/ui/icons';
import { toggleAccountPin, usePinnedAccounts } from '../../lib/pinnedAccounts';

interface AccountPinToggleProps {
  broker: string;
}

export function AccountPinToggle({ broker }: AccountPinToggleProps) {
  const pinned = usePinnedAccounts().includes(broker);

  const handleClick = (e: MouseEvent) => {
    e.stopPropagation();
    toggleAccountPin(broker);
  };

  return (
    <IconButton
      icon={<IconPin size={13} />}
      label={pinned ? 'Unpin account from header' : 'Pin account to header'}
      variant="bare"
      tone={pinned ? 'active' : 'neutral'}
      aria-pressed={pinned}
      onClick={handleClick}
      onDoubleClick={e => e.stopPropagation()}
    />
  );
}
