import { MatchRecord } from '../types';

export type MatchQuarters = Pick<MatchRecord, 'q1' | 'q2' | 'q3' | 'q4'>;

export interface MatchTotals {
  cuervos: number;
  rival: number;
}

export function getMatchTotals(match: MatchQuarters): MatchTotals {
  return {
    cuervos: match.q1.cuervos + match.q2.cuervos + match.q3.cuervos + match.q4.cuervos,
    rival: match.q1.rival + match.q2.rival + match.q3.rival + match.q4.rival,
  };
}

export function getMatchResult(
  cuervosTotal: number,
  rivalTotal: number
): MatchRecord['resultado'] {
  if (cuervosTotal > rivalTotal) return 'Victoria';
  if (cuervosTotal < rivalTotal) return 'Derrota';
  return 'Empate';
}
