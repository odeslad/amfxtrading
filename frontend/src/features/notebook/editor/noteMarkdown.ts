import { toColorMarkdown } from './noteColors';

const RAW_TAG_START = /(?<!\\)<(?=[A-Za-z/!?])(?!\/?(?:strong|em)>)/g;
const IMAGE_START = /(?<!\\)!(?=\[)/g;
const LINK_DEFINITION = /^( {0,3})(?=\[[^\]]+\]:)/gm;

// The editor itself writes strong and em tags where formats cross; a typed tag is stored as &lt;.
// Markdown the editor has no node for would be dropped when a note is opened: show it as text.
export const toEditorMarkdown = (stored: string): string =>
  stored.replace(RAW_TAG_START, '&lt;').replace(IMAGE_START, '\\!').replace(LINK_DEFINITION, '$1\\');

const isBlankLine = (line: string): boolean => line.trim() === '' || line.trim() === '&nbsp;';

export function toStoredMarkdown(markdown: string): string {
  const lines = toColorMarkdown(markdown).split('\n');
  while (lines.length > 0 && isBlankLine(lines[lines.length - 1]!)) lines.pop();
  return lines.join('\n');
}
