import { describe, expect, it } from 'vitest';
import { GLYPHS, glyphStrokes } from '../../src/content/glyphs';
import { Tracer, type TraceMode } from '../../src/logic/tracer';

const line = (x0: number, y0: number, x1: number, y1: number) => [{ x: x0, y: y0 }, { x: x1, y: y1 }];
const make = (mode: TraceMode) =>
  new Tracer([line(0, 0, 100, 0), line(0, 100, 100, 100)], { spacing: 25, radius: 20, lookahead: 2, mode });

describe('Tracer (ordered)', () => {
  it('only wets the active stroke', () => {
    const t = make('ordered');
    expect(t.soak(50, 100, 1)).toHaveLength(0);
    expect(t.nodes.every((n) => !n.out)).toBe(true);
    expect(t.soak(0, 0, 1).length).toBeGreaterThan(0);
  });

  it('does not let water skip far ahead in the stroke', () => {
    const t = make('ordered');
    expect(t.soak(100, 0, 1)).toHaveLength(0);
  });

  it('moves to the next stroke when one is out, and finishes', () => {
    const t = make('ordered');
    for (const n of t.nodes.filter((n) => n.stroke === 0)) t.soak(n.x, n.y, 1);
    expect(t.activeStroke).toBe(1);
    expect(t.done).toBe(false);
    for (const n of t.nodes.filter((n) => n.stroke === 1)) t.soak(n.x, n.y, 1);
    expect(t.done).toBe(true);
    expect(t.progress).toBe(1);
  });

  it('needs more than one drop when amount is small', () => {
    const t = make('ordered');
    expect(t.soak(0, 0, 0.4)).toHaveLength(0);
    expect(t.soak(0, 0, 0.4)).toHaveLength(0);
    expect(t.soak(0, 0, 0.4).length).toBeGreaterThan(0);
  });
});

describe('Tracer (free)', () => {
  it('accepts any order', () => {
    const t = make('free');
    expect(t.soak(50, 100, 1).length).toBeGreaterThan(0);
  });
});

describe('letter A', () => {
  it('has three strokes (two slants, a crossbar) and a sensible number of flames', () => {
    const strokes = glyphStrokes(GLYPHS.A);
    expect(strokes).toHaveLength(3);
    const t = new Tracer(strokes.map((s) => s.map((p) => ({ x: p.x * 3.6, y: p.y * 3.6 }))), {
      spacing: 34,
      radius: 50,
      lookahead: 3,
      mode: 'ordered',
    });
    expect(t.nodes.length).toBeGreaterThan(12);
    expect(t.nodes.length).toBeLessThan(40);
  });
});
