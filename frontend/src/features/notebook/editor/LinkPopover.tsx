import { useState, type FormEvent } from 'react';
import { Button, Popover, TextInput } from '../../../shared/ui';
import { normalizeLink, openLink } from './noteLinks';
import styles from './NoteEditor.module.css';

interface LinkPopoverProps {
  href: string;
  onApply: (href: string) => void;
  onRemove: () => void;
  onClose: () => void;
}

export function LinkPopover({ href, onApply, onRemove, onClose }: LinkPopoverProps) {
  const [address, setAddress] = useState(href);
  const [invalid, setInvalid] = useState(false);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const url = normalizeLink(address);
    if (url) onApply(url);
    else setInvalid(true);
  }

  return (
    <Popover open onClose={onClose} style={{ left: 6, top: '100%', maxWidth: 'calc(100% - 12px)' }}>
      <form className={styles.linkForm} onSubmit={handleSubmit}>
        <TextInput
          autoFocus
          aria-label="Link address"
          placeholder="https://"
          inputMode="url"
          className={styles.linkInput}
          value={address}
          invalid={invalid}
          onChange={(event) => { setAddress(event.target.value); setInvalid(false); }}
        />
        <Button type="submit" variant="primary">Apply</Button>
        {href !== '' && <Button type="button" variant="outlined" onClick={() => openLink(href)}>Open</Button>}
        {href !== '' && <Button type="button" variant="outlined" onClick={onRemove}>Remove</Button>}
      </form>
    </Popover>
  );
}
