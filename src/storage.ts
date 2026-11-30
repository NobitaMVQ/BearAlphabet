import { countAfterCompletion, countAtStart } from './logic/progress';

const KEY = 'feuerwehr-abc:v2';

interface LetterProgress {
  /** Completions in the current round, 0..10. */
  count: number;
  /** Finished rounds (3 stars earned and started over). */
  rounds: number;
}

interface Save {
  letters: Record<string, LetterProgress>;
}

function read(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { letters: {}, ...JSON.parse(raw) };
  } catch {
    /* private mode or blocked storage: play without saving */
  }
  return { letters: {} };
}

function write(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* ignore */
  }
}

/** Called when a level starts. A finished round (3 stars) starts over from 0. Returns the count to show. */
export function beginLevel(id: string): number {
  const save = read();
  const entry = save.letters[id] ?? { count: 0, rounds: 0 };
  const start = countAtStart(entry.count);
  if (start !== entry.count) {
    entry.rounds += 1;
    entry.count = start;
    save.letters[id] = entry;
    write(save);
  }
  return start;
}

/** A letter was put out. Returns the new count in the current round. */
export function recordCompletion(id: string): number {
  const save = read();
  const entry = save.letters[id] ?? { count: 0, rounds: 0 };
  entry.count = countAfterCompletion(entry.count);
  save.letters[id] = entry;
  write(save);
  return entry.count;
}

/** Completions in the current round (0..10), for showing stars without starting a level. */
export function getCount(id: string): number {
  return read().letters[id]?.count ?? 0;
}
