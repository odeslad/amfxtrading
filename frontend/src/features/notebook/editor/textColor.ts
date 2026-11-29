import { Mark, type MarkdownToken } from '@tiptap/core';
import { findColorStart, isTextColor, matchColoredText, renderColoredText, type TextColor } from './noteColors';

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
    start: findColorStart,
    tokenize(src, _tokens, lexer): MarkdownToken | undefined {
      const found = matchColoredText(src);
      return found ? { type: 'textColor', ...found, tokens: lexer.inlineTokens(found.text) } : undefined;
    },
  },

  parseMarkdown(token, helpers) {
    return helpers.applyMark('textColor', helpers.parseInline(token.tokens ?? []), { color: token.color as TextColor });
  },

  renderMarkdown(node, helpers) {
    return renderColoredText(String(node.attrs?.color), helpers.renderChildren(node));
  },
});
