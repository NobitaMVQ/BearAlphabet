import { type Pt, parsePath } from '../logic/geometry';

/**
 * A letter to put out.
 *
 * Strokes are SVG paths (absolute M, L, C) in a 0..100 box, y pointing down, in writing order, each drawn in
 * the direction the pen moves. The baseline is y = 80; capitals reach y = 10.
 *
 * DRAFT: the shapes are a simplified school script and still need checking against the script the school
 * will teach (see docs/handwriting.md).
 */
export interface Glyph {
  id: string;
  char: string;
  strokes: string[];
  /** Key of the word that starts with this letter (audio key and display text, see content/voice-lines.ts). */
  wordKey: string;
  word: string;
}

export const GLYPHS: Record<string, Glyph> = {
  A: {
    id: 'A',
    char: 'A',
    strokes: [
      // Up the left side, over the round top, down the right side.
      'M14 80 C 26 56 40 12 50 10 C 60 12 74 56 86 80',
      // Crossbar, left to right.
      'M30 56 C 42 53 58 53 70 56',
    ],
    wordKey: 'word-a',
    word: 'Apfel',
  },
};

export function glyphStrokes(glyph: Glyph): Pt[][] {
  return glyph.strokes.map((d) => parsePath(d));
}
