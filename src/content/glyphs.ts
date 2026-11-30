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
export type GlyphKind = 'letters' | 'numbers';

export interface Glyph {
  id: string;
  char: string;
  kind: GlyphKind;
  strokes: string[];
}

export const GLYPHS: Record<string, Glyph> = {
  A: {
    id: 'A',
    char: 'A',
    kind: 'letters',
    strokes: [
      // 1. Left slanted line: from the top point down to the bottom left.
      'M50 10 L14 80',
      // 2. Right slanted line: from the top point down to the bottom right.
      'M50 10 L86 80',
      // 3. Crossbar, left to right, meeting both slanted lines.
      'M27 56 L73 56',
    ],
  },
  // Digits, 0..9, in the usual German teaching order and direction. Each fits the same 0..100 box as the letters.
  '0': { id: '0', char: '0', kind: 'numbers', strokes: ['M50 10 C 22 10 22 80 50 80 C 78 80 78 10 50 10'] },
  '1': { id: '1', char: '1', kind: 'numbers', strokes: ['M30 34 L54 10 L54 80'] },
  '2': { id: '2', char: '2', kind: 'numbers', strokes: ['M24 30 C 24 4 76 4 76 30 C 76 48 44 62 22 80 L 80 80'] },
  '3': {
    id: '3',
    char: '3',
    kind: 'numbers',
    strokes: ['M24 22 C 34 2 76 4 72 28 C 70 44 52 46 42 46 C 72 44 82 74 58 80 C 42 84 28 76 22 66'],
  },
  '4': { id: '4', char: '4', kind: 'numbers', strokes: ['M60 10 L18 58 L84 58', 'M62 10 L62 80'] },
  '5': { id: '5', char: '5', kind: 'numbers', strokes: ['M34 10 L28 44 C 42 36 78 36 78 60 C 78 82 44 88 22 70', 'M34 10 L76 10'] },
  '6': { id: '6', char: '6', kind: 'numbers', strokes: ['M72 12 C 40 24 24 52 24 66 C 24 92 76 90 76 66 C 76 42 32 44 24 66'] },
  '7': { id: '7', char: '7', kind: 'numbers', strokes: ['M22 10 L78 10 L42 80'] },
  '8': {
    id: '8',
    char: '8',
    kind: 'numbers',
    // Starts at the top, goes down the left side to the middle, round the bottom, up to the middle, and closes at the top.
    strokes: ['M50 10 C 20 10 20 38 50 46 C 80 54 82 80 50 80 C 18 80 20 54 50 46 C 80 38 80 10 50 10'],
  },
  '9': { id: '9', char: '9', kind: 'numbers', strokes: ['M72 32 C 72 4 28 4 28 30 C 28 56 72 56 72 32 C 72 54 66 78 34 80'] },
};

/** All letters or all numbers, in teaching order. */
export function glyphsOfKind(kind: GlyphKind): Glyph[] {
  return Object.values(GLYPHS).filter((g) => g.kind === kind);
}

export function glyphStrokes(glyph: Glyph): Pt[][] {
  return glyph.strokes.map((d) => parsePath(d));
}
