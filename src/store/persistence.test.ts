import { describe, expect, it } from 'vitest';
import { FUNDAMENTAL_5V5_PLAYS } from '../data/tacticalPlays';
import { STORAGE_KEY } from '../lib/storageKey';
import { migrateCuervosState, partializeCuervosState } from './persistence';
import { useCuervosStore } from './useCuervosStore';

const EXPECTED_PERSISTED_KEYS = [
  'activeFormationId',
  'activeSequenceFrameIndex',
  'activeSequenceId',
  'currentStepIndex',
  'drawings',
  'matchLogs',
  'players',
  'scoutingCards',
  'sequences',
  'simulationSpeed',
  'tacticalCards',
  'tokens',
];

describe('useCuervosStore persistence contract', () => {
  it('configures persist middleware with STORAGE_KEY and version 2', () => {
    const options = useCuervosStore.persist.getOptions();

    expect(options.name).toBe(STORAGE_KEY);
    expect(options.version).toBe(2);
  });

  it('persists the exact set of 12 domain keys at version 2 and excludes all transient UI state', () => {
    const store = useCuervosStore.getState();

    // Mutate transient UI state that must never be persisted
    store.setActiveTab('plantilla');
    store.toggleFullScreen();
    store.setDrawingMode('draw');
    store.setDrawColor('#FFFFFF');
    store.setDrawWidth(6);
    store.setIsPlayingSequence(true);
    store.setSelectedPlayerId('player-1');

    // Mutate a persisted field to verify synchronous localStorage write
    store.updateTokenPosition('c-1', 62, 58);

    const raw = localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();

    const parsed = JSON.parse(raw as string) as {
      state: Record<string, unknown>;
      version: number;
    };

    expect(parsed.version).toBe(2);
    expect(Object.keys(parsed.state).sort()).toEqual(EXPECTED_PERSISTED_KEYS);

    const partialized = partializeCuervosState(useCuervosStore.getState());
    expect(Object.keys(partialized).sort()).toEqual(EXPECTED_PERSISTED_KEYS);

    const persistedTokens = parsed.state.tokens as Array<{ id: string; x: number; y: number }>;
    const c1 = persistedTokens.find((t) => t.id === 'c-1');
    expect(c1?.x).toBe(62);
    expect(c1?.y).toBe(58);
  });

  it('migrates version 1 persisted state by backfilling 5v5 plays, defaults, legacy seed names, and tokens', () => {
    const legacyV1State = {
      players: [
        { id: 'player-1', nombre: 'Mateo "El Muro" Torres', dorsal: 15, faltasEnVivo: 2 },
        { id: 'player-5', nombre: 'Joaco "Perro" Roldán', dorsal: 5, faltasEnVivo: 1 },
      ],
      tokens: [
        { id: 'c-1', type: 'cuervos', playerId: 'player-1', label: 'MATE', number: 99, x: 50, y: 64, fouls: 0 },
        { id: 'c-5', type: 'cuervos', playerId: 'player-5', label: 'JOAC', number: 5, x: 72, y: 70, fouls: 0 },
      ],
      sequences: [],
    };

    const migrated = migrateCuervosState(legacyV1State, 1);

    expect(migrated.activeSequenceId).toBe('play-pick-and-roll');
    expect(migrated.simulationSpeed).toBe(1);
    expect(migrated.sequences.map((s) => s.id)).toEqual(FUNDAMENTAL_5V5_PLAYS.map((p) => p.id));
    expect(migrated.players.find((p) => p.id === 'player-1')?.nombre).toBe('Drigo "El Muro"');
    expect(migrated.players.find((p) => p.id === 'player-5')?.nombre).toBe('Martin "Perro"');
    expect(migrated.tokens.find((t) => t.id === 'c-1')).toMatchObject({
      label: 'DRIG',
      number: 15,
      fouls: 2,
    });
    expect(migrated.tokens.find((t) => t.id === 'c-5')).toMatchObject({
      label: 'MART',
      number: 5,
      fouls: 1,
    });
  });
});
