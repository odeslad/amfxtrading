export interface OverlapText {
  raw: string;
  text: string;
  tag: 'strong' | 'em';
}

const OVERLAP = /^<(strong|em)>([\s\S]+?)<\/\1>/;

export const findOverlapStart = (src: string): number => src.search(/<(?:strong|em)>/);

// Where bold and italic cross, the editor stores one of them as a tag, with any format inside.
export function matchOverlap(src: string): OverlapText | null {
  const found = OVERLAP.exec(src);
  return found ? { raw: found[0], text: found[2]!, tag: found[1] as OverlapText['tag'] } : null;
}
