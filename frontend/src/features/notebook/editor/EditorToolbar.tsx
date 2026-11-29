import { useState, type ReactNode } from 'react';
import { useEditorState, type Editor } from '@tiptap/react';
import { IconButton } from '../../../shared/ui';
import {
  IconBold, IconBulletList, IconChecklist, IconHeading, IconItalic, IconLink, IconNumberedList, IconQuote, IconRedo, IconTextColor, IconUndo,
} from '../../../shared/ui/icons';
import { ColorRow } from './ColorRow';
import { HEADING_LEVEL } from './noteExtensions';
import type { TextColor } from './noteColors';
import styles from './NoteEditor.module.css';

interface EditorToolbarProps {
  editor: Editor;
  onLink: () => void;
}

interface ToolProps {
  icon: ReactNode;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function Tool({ icon, label, active, disabled, onClick }: ToolProps) {
  return (
    <IconButton
      variant="bare"
      icon={icon}
      label={label}
      aria-pressed={active}
      disabled={disabled}
      className={`${styles.tool} ${active ? styles.toolActive : ''}`}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    />
  );
}

export function EditorToolbar({ editor, onLink }: EditorToolbarProps) {
  const [colorsOpen, setColorsOpen] = useState(false);
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      heading: current.isActive('heading'),
      bold: current.isActive('bold'),
      italic: current.isActive('italic'),
      color: (current.getAttributes('textColor').color ?? null) as TextColor | null,
      bulletList: current.isActive('bulletList'),
      orderedList: current.isActive('orderedList'),
      taskList: current.isActive('taskList'),
      quote: current.isActive('blockquote'),
      link: current.isActive('link'),
      canUndo: current.can().undo(),
      canRedo: current.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();

  function handlePickColor(color: TextColor | null) {
    if (color) chain().setMark('textColor', { color }).run();
    else chain().unsetMark('textColor', { extendEmptyMarkRange: true }).run();
  }

  return (
    <>
      <div className={styles.toolbar} role="toolbar" aria-label="Text format">
        <Tool icon={<IconHeading />} label="Heading" active={state.heading} onClick={() => chain().toggleHeading({ level: HEADING_LEVEL }).run()} />
        <Tool icon={<IconBold />} label="Bold" active={state.bold} onClick={() => chain().toggleBold().run()} />
        <Tool icon={<IconItalic />} label="Italic" active={state.italic} onClick={() => chain().toggleItalic().run()} />
        <IconButton
          variant="bare"
          icon={<IconTextColor underline={state.color ? `var(--${state.color})` : undefined} />}
          label="Text colour"
          aria-expanded={colorsOpen}
          className={`${styles.tool} ${colorsOpen || state.color ? styles.toolActive : ''}`}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setColorsOpen((open) => !open)}
        />
        <span className={styles.separator} />
        <Tool icon={<IconBulletList />} label="Bullet list" active={state.bulletList} onClick={() => chain().toggleBulletList().run()} />
        <Tool icon={<IconNumberedList />} label="Numbered list" active={state.orderedList} onClick={() => chain().toggleOrderedList().run()} />
        <Tool icon={<IconChecklist />} label="Checklist" active={state.taskList} onClick={() => chain().toggleTaskList().run()} />
        <Tool icon={<IconQuote />} label="Quote" active={state.quote} onClick={() => chain().toggleBlockquote().run()} />
        <span className={styles.separator} />
        <Tool icon={<IconLink />} label="Link" active={state.link} onClick={onLink} />
        <span className={styles.separator} />
        <Tool icon={<IconUndo />} label="Undo" disabled={!state.canUndo} onClick={() => chain().undo().run()} />
        <Tool icon={<IconRedo />} label="Redo" disabled={!state.canRedo} onClick={() => chain().redo().run()} />
      </div>
      {colorsOpen && <ColorRow current={state.color} onPick={handlePickColor} />}
    </>
  );
}
