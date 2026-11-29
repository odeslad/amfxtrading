// Spec 066: notes are stored as Markdown; the calendar shows them as plain text.

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };

const ESCAPED_RE = /\\([!-/:-@[\\\]^_`{|}~])/g;
const MASK_BASE = 0xe000;
const MASKED_RE = new RegExp(`[${String.fromCharCode(MASK_BASE)}-${String.fromCharCode(MASK_BASE + 0x7f)}]`, 'g');

// A colour never goes past its paragraph.
const COLOR_RE = /\{(?:green|red|orange|blue|gold)\}((?:(?!\{\/\}|\n[ \t]*\n)[\s\S])+)\{\/\}/g;

const maskEscapes = (text: string): string =>
  text.replace(ESCAPED_RE, (_match, char: string) => String.fromCharCode(MASK_BASE + char.charCodeAt(0)));

const unmaskEscapes = (text: string): string =>
  text.replace(MASKED_RE, char => String.fromCharCode(char.charCodeAt(0) - MASK_BASE));

const decodeEntities = (text: string): string =>
  text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_match, name: string) => ENTITIES[name]!);

const stripBlockMarks = (line: string): string =>
  line
    .replace(/^\s*(?:>\s?)+/, '')
    .replace(/^\s*#{1,6}\s+/, '')
    .replace(/^\s*(?:[-*+]|\d{1,9}[.)])\s+/, '')
    .replace(/^\[[ xX]\]\s+/, '')
    .trim();

const stripInlineMarks = (text: string): string =>
  text
    .replace(/<\/?(?:strong|em)>/g, '')
    .replace(/!?\[([^\]]*)\]\([^)\s]*(?:\s+"[^"]*")?\)/g, '$1')
    .replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, '$1')
    .replace(/~~(?=\S)(.+?)(?<=\S)~~/g, '$1')
    .replace(/\*(?=\S)(.+?)(?<=\S)\*/g, '$1');

export function previewOf(markdown: string, length: number): string {
  const text = maskEscapes(markdown)
    .replace(/\r\n/g, '\n')
    .replace(COLOR_RE, '$1')
    .split('\n')
    .map(line => stripInlineMarks(stripBlockMarks(line)))
    .filter(line => line !== '')
    .join('\n');
  return decodeEntities(unmaskEscapes(text)).slice(0, length).trimEnd();
}
