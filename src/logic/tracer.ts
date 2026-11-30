import { type Pt, dist, resample } from './geometry';

/**
 * ordered: strokes are put out one after another, in writing order (teaches letter formation).
 * free:    flames go out in any order (recognition only; for the very youngest).
 */
export type TraceMode = 'ordered' | 'free';

export interface FlameNode {
  x: number;
  y: number;
  stroke: number;
  /** Position within its stroke, 0 = where the pen starts. */
  index: number;
  /** 1 = burning fully, 0 = out. */
  heat: number;
  out: boolean;
}

export interface TracerOptions {
  /** Distance between flames along the stroke. */
  spacing: number;
  /** How close the water must land to a flame to wet it. */
  radius: number;
  /** In ordered mode: how many flames ahead of the first burning one still count. */
  lookahead: number;
  mode: TraceMode;
}

/** Rules for putting out a letter. No timers, no failure: water that misses simply does nothing. */
export class Tracer {
  readonly nodes: FlameNode[] = [];
  readonly strokeCount: number;

  constructor(
    strokes: Pt[][],
    readonly options: TracerOptions,
  ) {
    this.strokeCount = strokes.length;
    strokes.forEach((stroke, s) => {
      resample(stroke, options.spacing).forEach((p, index) => {
        this.nodes.push({ x: p.x, y: p.y, stroke: s, index, heat: 1, out: false });
      });
    });
  }

  /** The stroke the child should work on now, or -1 when everything is out. */
  get activeStroke(): number {
    return this.nodes.find((n) => !n.out)?.stroke ?? -1;
  }

  get done(): boolean {
    return this.nodes.every((n) => n.out);
  }

  /** 0..1 share of flames that are out. */
  get progress(): number {
    return this.nodes.filter((n) => n.out).length / this.nodes.length;
  }

  /** First burning flame of the active stroke: where the hint dot belongs. */
  nextNode(): FlameNode | undefined {
    return this.nodes.find((n) => !n.out);
  }

  /** Water landed at (x, y). Returns the flames that went out because of it. */
  soak(x: number, y: number, amount: number): FlameNode[] {
    const { radius, lookahead, mode } = this.options;
    const next = this.nextNode();
    const extinguished: FlameNode[] = [];
    for (const n of this.nodes) {
      if (n.out || dist(n, { x, y }) > radius) continue;
      if (mode === 'ordered' && next && (n.stroke !== next.stroke || n.index > next.index + lookahead)) continue;
      n.heat = Math.max(0, n.heat - amount);
      if (n.heat === 0) {
        n.out = true;
        extinguished.push(n);
      }
    }
    return extinguished;
  }
}
