import { type Pt, parsePath } from '../logic/geometry';

/**
 * A letter to put out.
 *
 * Strokes are SVG paths (absolute M, L, C) in a 0..100 box, y pointing down, in writing order, each drawn in
 * the direction the pen moves. The baseline is y = 80; capitals reach y = 10.
 *
 * The capital A follows the standard teaching order (two slanted lines meeting at a point, then the crossbar).
 * Other letters must be checked against the script the child learns (see docs/handwriting.md).
 */
export interface Glyph {
  id: string;
  char: string;
  strokes: string[];
}

export const GLYPHS: Record<string, Glyph> = {
  A: {
    id: 'A',
    char: 'A',
    strokes: [
      // 1. Left slanted line: from the top point down to the bottom left.
      'M50 10 L14 80',
      // 2. Right slanted line: from the top point down to the bottom right.
      'M50 10 L86 80',
      // 3. Crossbar, left to right, meeting both slanted lines.
      'M27 56 L73 56',
    ],
  },
};

export function glyphStrokes(glyph: Glyph): Pt[][] {
  return glyph.strokes.map((d) => parsePath(d));
}
