import { describe, expect, it } from 'vitest';
import { getMatchResult, getMatchTotals, type MatchQuarters } from './matchResult';
import type { MatchRecord } from '../types';

describe('matchResult', () => {
  it.each<{ name: string; quarters: MatchQuarters; expected: { cuervos: number; rival: number } }>([
    {
      name: 'sums positive quarter scores',
      quarters: {
        q1: { cuervos: 14, rival: 12 },
        q2: { cuervos: 16, rival: 13 },
        q3: { cuervos: 12, rival: 15 },
        q4: { cuervos: 22, rival: 14 },
      },
      expected: { cuervos: 64, rival: 54 },
    },
    {
      name: 'handles zero scores across all quarters',
      quarters: {
        q1: { cuervos: 0, rival: 0 },
        q2: { cuervos: 0, rival: 0 },
        q3: { cuervos: 0, rival: 0 },
        q4: { cuervos: 0, rival: 0 },
      },
      expected: { cuervos: 0, rival: 0 },
    },
    {
      name: 'sums tied asymmetric quarters',
      quarters: {
        q1: { cuervos: 20, rival: 10 },
        q2: { cuervos: 10, rival: 20 },
        q3: { cuervos: 15, rival: 15 },
        q4: { cuervos: 12, rival: 12 },
      },
      expected: { cuervos: 57, rival: 57 },
    },
  ])('getMatchTotals $name', ({ quarters, expected }) => {
    expect(getMatchTotals(quarters)).toEqual(expected);
  });

  it.each<{ cuervos: number; rival: number; expected: MatchRecord['resultado'] }>([
    { cuervos: 64, rival: 54, expected: 'Victoria' },
    { cuervos: 54, rival: 64, expected: 'Derrota' },
    { cuervos: 60, rival: 60, expected: 'Empate' },
    { cuervos: 0, rival: 0, expected: 'Empate' },
  ])('getMatchResult($cuervos, $rival) returns $expected', ({ cuervos, rival, expected }) => {
    expect(getMatchResult(cuervos, rival)).toBe(expected);
  });
});
