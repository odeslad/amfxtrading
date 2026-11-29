import { Mark, type MarkdownToken } from '@tiptap/core';

export const TEXT_COLORS = ['green', 'red', 'orange', 'blue', 'gold'] as const;

export type TextColor = (typeof TEXT_COLORS)[number];

const NAMES = TEXT_COLORS.join('|');
const COLOR_START = new RegExp(`^\\{(${NAMES})\\}`);
const COLOR_END = /\\[\s\S]|\{\/\}|\n[ \t]*\n/g;
const MARK_LIKE_TEXT = new RegExp(`(\\\\*)\\{(?=(?:${NAMES}|/)\\})`, 'g');

// Private characters stand for the marks until the text that looks like one is escaped.
const OPEN = String.fromCharCode(0xe0f0);
const CLOSE = String.fromCharCode(0xe0f1);
const RENDERED_OPEN = new RegExp(`${OPEN}(${NAMES})${OPEN}`, 'g');

const isEven = (count: number): boolean => count % 2 === 0;

export const toColorMarkdown = (markdown: string): string =>
  markdown
    .replace(MARK_LIKE_TEXT, (_match, slashes: string) => `${slashes}${isEven(slashes.length) ? '\\' : ''}{`)
    .replace(RENDERED_OPEN, '{$1}')
    .replaceAll(CLOSE, '{/}');

const isTextColor = (value: unknown): value is TextColor => TEXT_COLORS.some((color) => color === value);

export const TextColorMark = Mark.create({
  name: 'textColor',
  priority: 1100,

  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-text-color'),
        renderHTML: ({ color }) => ({ 'data-text-color': color as TextColor }),
      },
    };
  },

  parseHTML() {
    return [{
      tag: 'span[data-text-color]',
      getAttrs: (element) => (isTextColor(element.getAttribute('data-text-color')) ? null : false),
    }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', HTMLAttributes, 0];
  },

  markdownTokenizer: {
    name: 'textColor',
    level: 'inline',
    start: (src) => src.search(/\{[a-z]+\}/),
    tokenize(src, _tokens, lexer): MarkdownToken | undefined {
      const opening = COLOR_START.exec(src);
      if (!opening) return undefined;
      const start = opening[0].length;
      const end = [...src.slice(start).matchAll(COLOR_END)].find(([found]) => !found.startsWith('\\'));
      if (!end || end[0] !== '{/}' || end.index === 0) return undefined;
      const text = src.slice(start, start + end.index);
      return {
        type: 'textColor',
        raw: src.slice(0, start + end.index + end[0].length),
        text,
        color: opening[1],
        tokens: lexer.inlineTokens(text),
      };
    },
  },

  parseMarkdown(token, helpers) {
    return helpers.applyMark('textColor', helpers.parseInline(token.tokens ?? []), { color: token.color as TextColor });
  },

  renderMarkdown(node, helpers) {
    return `${OPEN}${String(node.attrs?.color)}${OPEN}${helpers.renderChildren(node)}${CLOSE}`;
  },
});
