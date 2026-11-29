import type { EditorView } from '@tiptap/pm/view';
import { Fragment, Slice, type Node, type Schema } from '@tiptap/pm/model';
import { parsePastedText, type PastedBlock } from './pastedText';

function toNode(schema: Schema, block: PastedBlock): Node {
  const { paragraph, hardBreak, bulletList, listItem } = schema.nodes;
  const textOf = (text: string): Node[] => (text === '' ? [] : [schema.text(text)]);
  if (block.type === 'list') {
    return bulletList!.create(null, block.items.map((item) => listItem!.create(null, paragraph!.create(null, textOf(item)))));
  }
  const content = block.lines.flatMap((line, index) => (index === 0 ? textOf(line) : [hardBreak!.create(), ...textOf(line)]));
  return paragraph!.create(null, content);
}

// An image alone is left to the day note, which uploads it. Word adds a picture of the text
// to the clipboard, so a paste that also carries text never reaches that upload.
export function handleNotePaste(view: EditorView, event: ClipboardEvent): boolean {
  const data = event.clipboardData;
  if (!data) return false;
  const text = data.getData('text/plain');
  if (data.files.length > 0) {
    if (text.trim() === '') return true;
    event.stopPropagation();
  }
  if (data.getData('text/html') !== '' || view.state.selection.$from.parent.type.spec.code) return false;

  const blocks = parsePastedText(text);
  if (!blocks) return false;
  const nodes = blocks.map((block) => toNode(view.state.schema, block));
  view.dispatch(view.state.tr.replaceSelection(Slice.maxOpen(Fragment.from(nodes))).scrollIntoView());
  return true;
}
