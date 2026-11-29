import { Extension, type MarkdownToken } from '@tiptap/core';
import { findOverlapStart, matchOverlap, type OverlapText } from './noteOverlaps';

const MARK_OF_TAG: Record<OverlapText['tag'], string> = { strong: 'bold', em: 'italic' };

export const OverlapTags = Extension.create({
  name: 'overlapTags',

  markdownTokenizer: {
    name: 'overlapTags',
    level: 'inline',
    start: findOverlapStart,
    tokenize(src, _tokens, lexer): MarkdownToken | undefined {
      const found = matchOverlap(src);
      return found ? { type: 'overlapTags', ...found, tokens: lexer.inlineTokens(found.text) } : undefined;
    },
  },

  parseMarkdown(token, helpers) {
    return helpers.applyMark(MARK_OF_TAG[token.tag as OverlapText['tag']], helpers.parseInline(token.tokens ?? []));
  },
});
