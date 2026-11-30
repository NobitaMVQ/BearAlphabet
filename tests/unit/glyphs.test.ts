import { describe, expect, it } from 'vitest';
import { GLYPHS, glyphStrokes, glyphsOfKind } from '../../src/content/glyphs';
import { VOICE_LINES } from '../../src/content/voice-lines';
import { Tracer } from '../../src/logic/tracer';

const all = Object.values(GLYPHS);

describe('glyph data', () => {
  it('has the letters A to Z and the digits 0 to 9, in order', () => {
    expect(glyphsOfKind('letters').map((g) => g.id).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    expect(glyphsOfKind('numbers').map((g) => g.id)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
  });

  it.each(all.map((g) => [g.id, g] as const))('%s fits the box and has a sensible size', (_id, glyph) => {
    const pts = glyphStrokes(glyph).flat();
    expect(Math.min(...pts.map((p) => p.x))).toBeGreaterThanOrEqual(10);
    expect(Math.max(...pts.map((p) => p.x))).toBeLessThanOrEqual(90);
    expect(Math.min(...pts.map((p) => p.y))).toBeGreaterThanOrEqual(5);
    expect(Math.max(...pts.map((p) => p.y))).toBeLessThanOrEqual(90);
    const tracer = new Tracer(glyphStrokes(glyph).map((s) => s.map((p) => ({ x: p.x * 3.6, y: p.y * 3.6 }))), {
      spacing: 34, radius: 50, lookahead: 3, mode: 'ordered',
    });
    expect(tracer.nodes.length).toBeGreaterThanOrEqual(8);
    expect(tracer.nodes.length).toBeLessThanOrEqual(45);
  });

  it.each(all.map((g) => [g.id, g] as const))('%s can be put out by tracing it in order', (_id, glyph) => {
    const tracer = new Tracer(glyphStrokes(glyph).map((s) => s.map((p) => ({ x: p.x * 3.6, y: p.y * 3.6 }))), {
      spacing: 34, radius: 50, lookahead: 3, mode: 'ordered',
    });
    for (const node of [...tracer.nodes]) tracer.soak(node.x, node.y, 1);
    expect(tracer.done).toBe(true);
  });

  it.each(all.map((g) => [g.id] as const))('%s has its spoken lines', (id) => {
    expect(VOICE_LINES[`prompt-${id.toLowerCase()}`]).toBeTruthy();
    expect(VOICE_LINES[`name-${id.toLowerCase()}`]).toBeTruthy();
  });
});
