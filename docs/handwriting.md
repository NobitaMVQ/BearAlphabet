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

## Capitals B–Z (done)

Standard print capitals in the usual German teaching order and direction (M and N follow the owner's reference sheets:
M has four strokes, N three, all drawn from the top): verticals top to bottom, bars left to right,
bowls (B, D, P, R) as one curve from the top of the vertical, C, G, S and the O family starting at the top right or
top centre, anticlockwise. Letters with a crossbar or tail put it last (A, E, F, H, K, Q, R, T, X, Y). Check them
against the school's alphabet sheet before the child learns from them.

## Digits 0–9 (done)

One continuous stroke each, except 4 (the slanted line with the bar, then the vertical line) and 5 (the vertical with
its belly, then the top bar). 1 has a small flag, 0 starts at the top and goes anticlockwise, 8 is a single figure-eight
stroke, 6 and 9 are a loop with a tail. Check them against the school's number sheet like the letters.

## Open decision

Which German school script will the child learn for the *other* letters, especially lowercase and joined forms
(Schulausgangsschrift, Lateinische Ausgangsschrift, Vereinfachte Ausgangsschrift, Grundschrift)? Before adding
more letters, decide the script, then write the glyphs against a sample sheet of it.
