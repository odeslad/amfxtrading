export interface PastedParagraph {
  type: 'paragraph';
  lines: string[];
}

export interface PastedList {
  type: 'list';
  items: string[];
}

export type PastedBlock = PastedParagraph | PastedList;

const BULLET = /^\s*[•●▪◦]\s*/;
const SENTENCE_END = /[.:;?!]$/;
const STARTS_LOWER = /^\p{Ll}/u;

const isContinuation = (previous: string, line: string): boolean =>
  previous !== '' && !SENTENCE_END.test(previous) && STARTS_LOWER.test(line);

function joinCutLines(lines: string[]): string[] {
  const joined: string[] = [];
  for (const line of lines) {
    const previous = joined[joined.length - 1] ?? '';
    if (isContinuation(previous, line)) joined[joined.length - 1] = `${previous} ${line}`;
    else joined.push(line);
  }
  return joined;
}

export function parsePastedText(text: string): PastedBlock[] | null {
  const source = text.split(/\r\n|\r|\n/).map((line) => line.trim());
  const lines = joinCutLines(source);
  if (lines.length === source.length && !lines.some((line) => BULLET.test(line))) return null;

  const blocks: PastedBlock[] = [];
  let open: PastedBlock | null = null;
  for (const line of lines) {
    if (line === '') {
      open = null;
      continue;
    }
    const isItem = BULLET.test(line);
    if (isItem && open?.type === 'list') open.items.push(line.replace(BULLET, ''));
    else if (!isItem && open?.type === 'paragraph') open.lines.push(line);
    else {
      open = isItem ? { type: 'list', items: [line.replace(BULLET, '')] } : { type: 'paragraph', lines: [line] };
      blocks.push(open);
    }
  }
  return blocks;
}
