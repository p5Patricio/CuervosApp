import { INITIAL_PLAYERS } from '../data/seedData';
import { FUNDAMENTAL_5V5_PLAYS } from '../data/tacticalPlays';
import { resolveCourtTokens } from '../domain/courtTokens';
import type { PlaySequence } from '../types';
import type { CuervosState } from './storeTypes';

export type PersistedCuervosState = Pick<
  CuervosState,
  | 'players'
  | 'tokens'
  | 'drawings'
  | 'activeFormationId'
  | 'currentStepIndex'
  | 'sequences'
  | 'activeSequenceId'
  | 'activeSequenceFrameIndex'
  | 'simulationSpeed'
  | 'tacticalCards'
  | 'matchLogs'
  | 'scoutingCards'
>;

export const partializeCuervosState = (
  state: CuervosState
): PersistedCuervosState => ({
  players: state.players,
  tokens: state.tokens,
  drawings: state.drawings,
  activeFormationId: state.activeFormationId,
  currentStepIndex: state.currentStepIndex,
  sequences: state.sequences,
  activeSequenceId: state.activeSequenceId,
  activeSequenceFrameIndex: state.activeSequenceFrameIndex,
  simulationSpeed: state.simulationSpeed,
  tacticalCards: state.tacticalCards,
  matchLogs: state.matchLogs,
  scoutingCards: state.scoutingCards,
});

export const migrateCuervosState = (
  persistedState: unknown,
  version: number
): PersistedCuervosState => {
  if (!persistedState || typeof persistedState !== 'object') {
    return persistedState as PersistedCuervosState;
  }

  let nextState: Partial<PersistedCuervosState> = {
    ...(persistedState as Partial<PersistedCuervosState>),
  };

  if (version < 2) {
    const existingSeqs: PlaySequence[] = nextState.sequences || [];
    const missingPlays = FUNDAMENTAL_5V5_PLAYS.filter(
      (p) => !existingSeqs.some((s) => s.id === p.id)
    );
    nextState = {
      ...nextState,
      sequences: [...missingPlays, ...existingSeqs],
      activeSequenceId: nextState.activeSequenceId || 'play-pick-and-roll',
      simulationSpeed: nextState.simulationSpeed || 1,
    };
  }

  if (Array.isArray(nextState.players)) {
    const initialPlayersById = new Map(INITIAL_PLAYERS.map((p) => [p.id, p]));
    const hasLegacySeedNames = nextState.players.some(
      (p) =>
        typeof p?.nombre === 'string' &&
        (p.nombre.includes('Mateo') || p.nombre.includes('Joaco'))
    );

    if (hasLegacySeedNames) {
      nextState.players = nextState.players.map((p) => {
        const seedMatch = initialPlayersById.get(p.id);
        return seedMatch ? { ...p, nombre: seedMatch.nombre } : p;
      });
    }
  }

  if (Array.isArray(nextState.tokens) && Array.isArray(nextState.players)) {
    nextState.tokens = resolveCourtTokens(nextState.tokens, nextState.players);
  }

  return nextState as PersistedCuervosState;
};
