import { Marked, type Token } from 'marked';
import { findColorStart, matchColoredText } from './editor/noteColors';
import { toEditorMarkdown } from './editor/noteMarkdown';
import { findOverlapStart, matchOverlap } from './editor/noteOverlaps';

const reader = new Marked({
  gfm: true,
  breaks: true,
  extensions: [
    {
      name: 'textColor',
      level: 'inline',
      start: findColorStart,
      tokenizer(src) {
        const found = matchColoredText(src);
        return found ? { type: 'textColor', ...found, tokens: this.lexer.inlineTokens(found.text) } : undefined;
      },
    },
    {
      name: 'overlapTags',
      level: 'inline',
      start: findOverlapStart,
      tokenizer(src) {
        const found = matchOverlap(src);
        return found ? { type: 'overlapTags', ...found, tokens: this.lexer.inlineTokens(found.text) } : undefined;
      },
    },
  ],
});

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };

const BLOCK_PARENTS = new Set(['list_item', 'blockquote']);

export const noteTokens = (text: string): Token[] => reader.lexer(toEditorMarkdown(text));

export const childrenOf = (token: Token): Token[] => ('tokens' in token ? token.tokens ?? [] : []);

export const decodeEntities = (text: string): string =>
  text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_match, name: string) => ENTITIES[name]!);

// The text of each block on its own, for places with no room for lists or headings.
export function noteLines(tokens: Token[]): Token[][] {
  return tokens.flatMap((token): Token[][] => {
    if (token.type === 'space' || token.type === 'hr' || token.type === 'checkbox' || token.raw.trim() === '&nbsp;') return [];
    if (token.type === 'list') return noteLines(token.items as Token[]);
    const children = childrenOf(token);
    if (BLOCK_PARENTS.has(token.type)) return noteLines(children);
    return [children.length > 0 ? children : [token]];
  });
}
