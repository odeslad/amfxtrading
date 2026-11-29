import { useState } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import { EditorToolbar } from './EditorToolbar';
import { LinkPopover } from './LinkPopover';
import { noteExtensions } from './noteExtensions';
import { openLink } from './noteLinks';
import { toEditorMarkdown, toStoredMarkdown } from './noteMarkdown';
import { handleNotePaste } from './pasteHandler';
import styles from './NoteEditor.module.css';

interface NoteEditorProps {
  initialMarkdown: string;
  label: string;
  placeholder: string;
  invalid: boolean;
  compact: boolean;
  onChange: (markdown: string) => void;
  onBlur: () => void;
}

const markdownOf = (editor: Editor): string => toStoredMarkdown(editor.getMarkdown());

const linkAt = (target: EventTarget | null): string | null =>
  target instanceof Element ? target.closest('a')?.getAttribute('href') ?? null : null;

export function NoteEditor({ initialMarkdown, label, placeholder, invalid, compact, onChange, onBlur }: NoteEditorProps) {
  const [linkHref, setLinkHref] = useState<string | null>(null);
  const [extensions] = useState(() => noteExtensions(placeholder));
  const [content] = useState(() => toEditorMarkdown(initialMarkdown));

  const editor = useEditor({
    extensions,
    content,
    contentType: 'markdown',
    onUpdate: ({ editor: changed }) => onChange(markdownOf(changed)),
    onBlur,
    editorProps: {
      attributes: { 'aria-label': label, 'aria-multiline': 'true', role: 'textbox', class: styles.content! },
      handlePaste: handleNotePaste,
      handleClick: (_view, _pos, event) => {
        const href = linkAt(event.target);
        if (!href) return false;
        if (compact) setLinkHref(href);
        else if (event.ctrlKey || event.metaKey) openLink(href);
        return false;
      },
    },
  });

  function handleLink() {
    const { href } = editor.getAttributes('link') as { href?: string };
    setLinkHref(href ?? '');
  }

  function handleApplyLink(href: string) {
    const chain = editor.chain().focus();
    if (editor.state.selection.empty && !editor.isActive('link')) {
      chain.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
    } else {
      chain.extendMarkRange('link').setLink({ href }).run();
    }
    setLinkHref(null);
  }

  function handleRemoveLink() {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkHref(null);
  }

  return (
    <div className={`${styles.editor} ${invalid ? styles.invalid : ''}`}>
      <div className={styles.head}>
        <EditorToolbar editor={editor} onLink={handleLink} />
        {linkHref !== null && (
          <LinkPopover href={linkHref} onApply={handleApplyLink} onRemove={handleRemoveLink} onClose={() => setLinkHref(null)} />
        )}
      </div>
      <EditorContent editor={editor} className={styles.body} />
    </div>
  );
}
