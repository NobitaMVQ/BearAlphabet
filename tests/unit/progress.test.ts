import { describe, expect, it } from 'vitest';
import { countAfterCompletion, countAtStart, earnsStar, starsFor } from '../../src/logic/progress';

describe('stars', () => {
  it('1st star after 1 play, 2nd after 5, 3rd after 10', () => {
    expect([0, 1, 4, 5, 9, 10].map(starsFor)).toEqual([0, 1, 1, 2, 2, 3]);
  });

  it('a star is earned exactly on plays 1, 5 and 10', () => {
    const earned = Array.from({ length: 10 }, (_, i) => i + 1).filter(earnsStar);
    expect(earned).toEqual([1, 5, 10]);
  });

  it('counts up to 10 and stays there', () => {
    expect(countAfterCompletion(0)).toBe(1);
    expect(countAfterCompletion(9)).toBe(10);
    expect(countAfterCompletion(10)).toBe(10);
  });

  it('after the 3rd star, the next play starts a new round from 0', () => {
    expect(countAtStart(10)).toBe(0);
    expect(countAtStart(9)).toBe(9);
    expect(countAtStart(0)).toBe(0);
  });
});
