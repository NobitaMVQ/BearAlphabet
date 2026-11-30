export interface Pt {
  x: number;
  y: number;
}

export const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Evenly spaced points along a polyline, including both ends. */
export function resample(points: Pt[], spacing: number): Pt[] {
  if (points.length < 2) return points.slice();
  const cumulative = [0];
  for (let i = 1; i < points.length; i++) cumulative.push(cumulative[i - 1] + dist(points[i - 1], points[i]));
  const total = cumulative[cumulative.length - 1];
  const steps = Math.max(1, Math.round(total / spacing));
  const out: Pt[] = [];
  let seg = 1;
  for (let k = 0; k <= steps; k++) {
    const d = (total * k) / steps;
    while (seg < cumulative.length - 1 && cumulative[seg] < d) seg++;
    const span = cumulative[seg] - cumulative[seg - 1] || 1;
    const t = (d - cumulative[seg - 1]) / span;
    out.push({
      x: points[seg - 1].x + (points[seg].x - points[seg - 1].x) * t,
      y: points[seg - 1].y + (points[seg].y - points[seg - 1].y) * t,
    });
  }
  return out;
}

/**
 * Flatten a tiny subset of SVG path syntax (absolute M, L, C only) into a polyline.
 * Glyph strokes are authored as SVG paths so they can be previewed in any browser.
 */
export function parsePath(d: string, samplesPerCurve = 18): Pt[] {
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+/g) ?? [];
  const out: Pt[] = [];
  let i = 0;
  let cmd = '';
  let cur: Pt = { x: 0, y: 0 };
  const num = (): number => parseFloat(tokens[i++]);
  const point = (): Pt => ({ x: num(), y: num() });
  while (i < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[i])) cmd = tokens[i++];
    if (cmd === 'M' || cmd === 'L') {
      cur = point();
      out.push(cur);
      cmd = 'L';
    } else if (cmd === 'C') {
      const p1 = point();
      const p2 = point();
      const p3 = point();
      for (let s = 1; s <= samplesPerCurve; s++) {
        const t = s / samplesPerCurve;
        const u = 1 - t;
        out.push({
          x: u * u * u * cur.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
          y: u * u * u * cur.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
        });
      }
      cur = p3;
    } else {
      throw new Error(`Unsupported path command near "${tokens[i]}"`);
    }
  }
  return out;
}
