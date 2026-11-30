# Letters: how a glyph is authored

A letter is a list of **strokes** in `src/content/glyphs.ts`. Each stroke is an SVG path using only absolute `M`, `L`
and `C`, in a 0..100 box, y pointing down. Capitals sit between y = 10 and the baseline at y = 80.

- Write strokes **in the order the child writes them**, each **in the direction the pen moves**. The game puts out
  flames in that order and shows the green start dot at the first point.
- Keep a stroke to one pen movement. A crossbar or a dot is its own stroke.
- Preview: paste the path into any SVG viewer (`<path d="..." fill="none" stroke="black" stroke-width="6"/>` in a
  `viewBox="0 0 100 100"`).
- Flames are placed every `TUNING.flameSpacing` stage pixels along the stroke, so long smooth strokes work better
  than many short ones.

## Capital A (done)

Three strokes, as taught: the left slanted line (top point to bottom left), the right slanted line (top point to
bottom right), then the crossbar (left to right).

## Open decision

Which German school script will the child learn for the *other* letters, especially lowercase and joined forms
(Schulausgangsschrift, Lateinische Ausgangsschrift, Vereinfachte Ausgangsschrift, Grundschrift)? Before adding
more letters, decide the script, then write the glyphs against a sample sheet of it.
