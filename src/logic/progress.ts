/** How many completions of a letter earn each star: 1st star after 1, 2nd after 5, 3rd after 10. */
export const STAR_AT = [1, 5, 10] as const;

/** A "round" is 10 completions. After the 3rd star, the next play starts a new round at 0. */
export const ROUND = STAR_AT[STAR_AT.length - 1];

export function starsFor(count: number): number {
  return STAR_AT.filter((threshold) => count >= threshold).length;
}

/** The count to show when a level starts: a finished round (3 stars) starts again from 0. */
export function countAtStart(count: number): number {
  return count >= ROUND ? 0 : count;
}

export function countAfterCompletion(count: number): number {
  return Math.min(ROUND, count + 1);
}

/** Is the star for this completion number earned right now? */
export function earnsStar(count: number): boolean {
  return (STAR_AT as readonly number[]).includes(count);
}
