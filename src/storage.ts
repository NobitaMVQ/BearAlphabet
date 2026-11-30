const KEY = 'feuerwehr-abc:v1';

interface Save {
  lettersDone: string[];
}

function read(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { lettersDone: [], ...JSON.parse(raw) };
  } catch {
    /* private mode or blocked storage: play without saving */
  }
  return { lettersDone: [] };
}

export function markLetterDone(id: string): void {
  const save = read();
  if (!save.lettersDone.includes(id)) save.lettersDone.push(id);
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* ignore */
  }
}

export function lettersDone(): string[] {
  return read().lettersDone;
}
