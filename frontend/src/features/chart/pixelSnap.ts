export type StrokeStyle = 'solid' | 'dashed' | 'dotted';

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

// Same thickness as the chart's price lines.
export const realThickness = (width: number, pixelRatio: number): number =>
  Math.max(1, Math.floor(width * pixelRatio));

// Same patterns as the chart's price lines.
export function dashPattern(style: StrokeStyle, thickness: number): number[] {
  if (style === 'dashed') return [2 * thickness, 2 * thickness];
  if (style === 'dotted') return [thickness, thickness];
  return [];
}

// CSS pixels to real ones. Straight segments land on whole pixels; sloped ones keep their exact ends.
export function snapSegment(segment: Segment, pixelRatio: number, thickness: number): Segment {
  const shift = thickness % 2 === 1 ? 0.5 : 0;
  const x1 = segment.x1 * pixelRatio;
  const y1 = segment.y1 * pixelRatio;
  const x2 = segment.x2 * pixelRatio;
  const y2 = segment.y2 * pixelRatio;
  const snap = (value: number) => Math.round(value) + shift;
  if (Math.abs(y2 - y1) < 0.5) return { x1: Math.round(x1), y1: snap(y1), x2: Math.round(x2), y2: snap(y1) };
  if (Math.abs(x2 - x1) < 0.5) return { x1: snap(x1), y1: Math.round(y1), x2: snap(x1), y2: Math.round(y2) };
  return { x1, y1, x2, y2 };
}
