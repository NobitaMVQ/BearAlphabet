import { describe, expect, it } from 'vitest';
import { dist, parsePath, resample } from '../../src/logic/geometry';

describe('resample', () => {
  it('keeps both ends and spaces points evenly', () => {
    const pts = resample([{ x: 0, y: 0 }, { x: 100, y: 0 }], 25);
    expect(pts).toHaveLength(5);
    expect(pts[0]).toEqual({ x: 0, y: 0 });
    expect(pts[4]).toEqual({ x: 100, y: 0 });
    expect(dist(pts[1], pts[2])).toBeCloseTo(25);
  });

  it('follows corners', () => {
    const pts = resample([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], 10);
    expect(pts).toHaveLength(3);
    expect(pts[1]).toEqual({ x: 10, y: 0 });
  });
});

describe('parsePath', () => {
  it('flattens lines and curves', () => {
    const pts = parsePath('M0 0 L10 0 C 10 5 5 10 0 10', 4);
    expect(pts[0]).toEqual({ x: 0, y: 0 });
    expect(pts[1]).toEqual({ x: 10, y: 0 });
    expect(pts).toHaveLength(2 + 4);
    expect(pts[pts.length - 1].x).toBeCloseTo(0);
    expect(pts[pts.length - 1].y).toBeCloseTo(10);
  });

  it('rejects commands it does not understand', () => {
    expect(() => parsePath('M0 0 Q 1 1 2 2')).toThrow();
  });
});
