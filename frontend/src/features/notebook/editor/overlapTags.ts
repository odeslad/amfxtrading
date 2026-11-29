import { Extension, type MarkdownToken } from '@tiptap/core';

const OVERLAP = /^<(strong|em)>([\s\S]+?)<\/\1>/;

const MARK_OF_TAG: Record<string, string> = { strong: 'bold', em: 'italic' };

// Where bold and italic cross, the editor stores one of them as a tag; this reads it back with any format inside.
export const OverlapTags = Extension.create({
  name: 'overlapTags',

  markdownTokenizer: {
    name: 'overlapTags',
    level: 'inline',
    start: (src) => src.search(/<(?:strong|em)>/),
    tokenize(src, _tokens, lexer): MarkdownToken | undefined {
      const found = OVERLAP.exec(src);
      if (!found) return undefined;
      const text = found[2]!;
      return { type: 'overlapTags', raw: found[0], text, tag: found[1], tokens: lexer.inlineTokens(text) };
    },
  },

  parseMarkdown(token, helpers) {
    return helpers.applyMark(MARK_OF_TAG[String(token.tag)]!, helpers.parseInline(token.tokens ?? []));
  },
});
