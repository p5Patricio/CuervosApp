import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BOARD_TOKENS,
  INITIAL_PLAYERS,
  INITIAL_SCOUTING,
  INITIAL_TACTICAL_CARDS,
} from '../data/seedData';
import { parseBackup } from './backupValidation';

describe('parseBackup', () => {
  it('accepts a minimal payload with players and tokens only', () => {
    const json = JSON.stringify({
      data: {
        players: INITIAL_PLAYERS,
        tokens: DEFAULT_BOARD_TOKENS,
      },
    });

    const parsed = parseBackup(json);
    expect(parsed).not.toBeNull();
    expect(parsed?.players).toHaveLength(INITIAL_PLAYERS.length);
    expect(parsed?.tokens).toHaveLength(DEFAULT_BOARD_TOKENS.length);
    expect(parsed?.drawings).toBeUndefined();
    expect(parsed?.sequences).toBeUndefined();
  });

  it('accepts optional collections when valid', () => {
    const json = JSON.stringify({
      data: {
        players: INITIAL_PLAYERS,
        tokens: DEFAULT_BOARD_TOKENS,
        drawings: [
          {
            id: 'draw-1',
            points: [
              { x: 10, y: 20 },
              { x: 40, y: 50 },
            ],
            color: '#ED4B00',
            width: 3,
            isArrow: true,
            type: 'arrow',
          },
        ],
        tacticalCards: INITIAL_TACTICAL_CARDS,
        scoutingCards: INITIAL_SCOUTING,
      },
    });

    const parsed = parseBackup(json);
    expect(parsed?.drawings).toHaveLength(1);
    expect(parsed?.tacticalCards).toHaveLength(INITIAL_TACTICAL_CARDS.length);
    expect(parsed?.scoutingCards).toHaveLength(INITIAL_SCOUTING.length);
  });

  it.each<{ name: string; input: string }>([
    { name: 'malformed JSON', input: '{not-json' },
    { name: 'missing data wrapper', input: JSON.stringify({ players: INITIAL_PLAYERS }) },
    {
      name: 'duplicate token IDs',
      input: JSON.stringify({
        data: {
          players: INITIAL_PLAYERS,
          tokens: [DEFAULT_BOARD_TOKENS[0], { ...DEFAULT_BOARD_TOKENS[1], id: DEFAULT_BOARD_TOKENS[0].id }],
        },
      }),
    },
    {
      name: 'invalid drawing type',
      input: JSON.stringify({
        data: {
          players: INITIAL_PLAYERS,
          tokens: DEFAULT_BOARD_TOKENS,
          drawings: [
            { id: 'd-1', points: [{ x: 10, y: 10 }], color: '#fff', width: 2, isArrow: false, type: 'zigzag' },
          ],
        },
      }),
    },
    {
      name: 'invalid tacticalCard section',
      input: JSON.stringify({
        data: {
          players: INITIAL_PLAYERS,
          tokens: DEFAULT_BOARD_TOKENS,
          tacticalCards: [{ ...INITIAL_TACTICAL_CARDS[0], seccion: 'desconocida' }],
        },
      }),
    },
    {
      name: 'invalid scoutingCard defense',
      input: JSON.stringify({
        data: {
          players: INITIAL_PLAYERS,
          tokens: DEFAULT_BOARD_TOKENS,
          scoutingCards: [{ ...INITIAL_SCOUTING[0], defensaSugerida: '4-1' }],
        },
      }),
    },
  ])('rejects $name', ({ input }) => {
    expect(parseBackup(input)).toBeNull();
  });
});
