import { describe, expect, it } from 'vitest';
import { DEFAULT_BOARD_TOKENS, INITIAL_PLAYERS } from '../data/seedData';
import { resolveCourtTokens } from './useCuervosStore';

describe('resolveCourtTokens referential identity', () => {
  it('returns the same array and token references when nothing changed', () => {
    const resolved = resolveCourtTokens(DEFAULT_BOARD_TOKENS, INITIAL_PLAYERS);
    const repeated = resolveCourtTokens(resolved, INITIAL_PLAYERS);

    expect(repeated).toBe(resolved);
    resolved.forEach((token, idx) => {
      expect(repeated[idx]).toBe(token);
    });
  });

  it('creates a new object only for the changed token and preserves all other token references', () => {
    const resolved = resolveCourtTokens(DEFAULT_BOARD_TOKENS, INITIAL_PLAYERS);
    const updatedPlayers = INITIAL_PLAYERS.map((player) =>
      player.id === 'player-2' ? { ...player, faltasEnVivo: player.faltasEnVivo + 1 } : player
    );

    const next = resolveCourtTokens(resolved, updatedPlayers);

    expect(next).not.toBe(resolved);
    resolved.forEach((prevToken, idx) => {
      const nextToken = next[idx];
      if (prevToken.id === 'c-2') {
        expect(nextToken).not.toBe(prevToken);
        expect(nextToken.fouls).toBe((prevToken.fouls ?? 0) + 1);
      } else {
        expect(nextToken).toBe(prevToken);
      }
    });
  });
});
