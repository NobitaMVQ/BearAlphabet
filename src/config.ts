import type { TraceMode } from './logic/tracer';

/** The scene is designed on a 1280x720 stage; the camera fits it to any screen and backgrounds bleed past it. */
export const DESIGN = { w: 1280, h: 720 };

export const COLORS = {
  sky: 0xbfe6ff,
  truckRed: 0xe63b2e,
  water: 0x4cb8ff,
  wet: 0x2f9bff,
  ground: 0x4a4e5a,
  /** Letters are red, numbers are blue, everywhere (doors, tiles, buildings). */
  letters: 0xe63b2e,
  numbers: 0x2f7be0,
};

/** Everything about how forgiving or generous the game feels lives here. */
export const TUNING = {
  /** Distance between flames along a stroke, in stage pixels. */
  flameSpacing: 34,
  /** How close a water drop must land to a flame, in stage pixels (generous: small fingers). */
  hitRadius: 50,
  /** In ordered mode, how far ahead of the first burning flame water still counts. */
  lookahead: 3,
  /** Heat removed from a flame per drop that lands on it (1 = out). */
  dropDamage: 0.34,
  dropsPerSecond: 55,
  dropFlightSeconds: 0.36,
  /** Seconds without progress before a ghost finger shows the way. */
  hintAfterSeconds: 5,
  /** Master volume, kept low on purpose. */
  volume: 0.5,
};

/** The letter is drawn at this size on the building (glyph units are 0..100). */
export const GLYPH_PLACEMENT = { x: 720, y: 194, scale: 3.6 };

export function traceMode(): TraceMode {
  try {
    const q = new URLSearchParams(location.search).get('mode');
    if (q === 'free' || q === 'ordered') return q;
  } catch {
    /* ignore */
  }
  return 'ordered';
}
