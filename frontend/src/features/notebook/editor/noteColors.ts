export const TEXT_COLORS = ['green', 'red', 'orange', 'blue', 'gold'] as const;

export type TextColor = (typeof TEXT_COLORS)[number];

export interface ColoredText {
  raw: string;
  text: string;
  color: TextColor;
}

const NAMES = TEXT_COLORS.join('|');
const COLOR_START = new RegExp(`^\\{(${NAMES})\\}`);
const COLOR_END = /\\[\s\S]|\{\/\}|\n[ \t]*\n/g;
const MARK_LIKE_TEXT = new RegExp(`(\\\\*)\\{(?=(?:${NAMES}|/)\\})`, 'g');

// Private characters stand for the marks until the text that looks like one is escaped.
const OPEN = String.fromCharCode(0xe0f0);
const CLOSE = String.fromCharCode(0xe0f1);
const RENDERED_OPEN = new RegExp(`${OPEN}(${NAMES})${OPEN}`, 'g');

const isEven = (count: number): boolean => count % 2 === 0;

export const isTextColor = (value: unknown): value is TextColor => TEXT_COLORS.some((color) => color === value);

export const findColorStart = (src: string): number => src.search(/\{[a-z]+\}/);

export function matchColoredText(src: string): ColoredText | null {
  const opening = COLOR_START.exec(src);
  if (!opening || !isTextColor(opening[1])) return null;
  const start = opening[0].length;
  const end = [...src.slice(start).matchAll(COLOR_END)].find(([found]) => !found.startsWith('\\'));
  if (!end || end[0] !== '{/}' || end.index === 0) return null;
  return {
    raw: src.slice(0, start + end.index + end[0].length),
    text: src.slice(start, start + end.index),
    color: opening[1],
  };
}

export const renderColoredText = (color: string, content: string): string => `${OPEN}${color}${OPEN}${content}${CLOSE}`;

export const toColorMarkdown = (markdown: string): string =>
  markdown
    .replace(MARK_LIKE_TEXT, (_match, slashes: string) => `${slashes}${isEven(slashes.length) ? '\\' : ''}{`)
    .replace(RENDERED_OPEN, '{$1}')
    .replaceAll(CLOSE, '{/}');
